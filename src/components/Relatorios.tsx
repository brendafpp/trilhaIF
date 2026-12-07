import { dataLocal, formatarDia, formatarDuracao, hoje } from "@/lib/datas";
import { evolucao, semanas, type Resposta } from "@/lib/relatorio";
import { pct, type Nota } from "@/lib/simulados";
import { criarCliente } from "@/lib/supabase/server";

const SEMANAS_NO_GRAFICO = 8;

type Linha = { respondida_em: string; correta: boolean | null; questoes: { disciplinas: { nome: string } } };

function Comparado({ rotulo, atual, antes, mostrar }: { rotulo: string; atual: number; antes: number; mostrar: (n: number) => string }) {
  const diferenca = atual - antes;
  return (
    <div className="rounded-xl bg-navy/5 p-3">
      <p className="text-xs font-semibold text-salvia">{rotulo}</p>
      <p className="font-display text-2xl font-bold">{mostrar(atual)}</p>
      <p className="text-xs text-navy/60">
        {diferenca === 0 ? "igual à anterior" : `${diferenca > 0 ? "▲" : "▼"} ${mostrar(Math.abs(diferenca))} vs. anterior`}
      </p>
    </div>
  );
}

/** Resumo semanal e evolução por matéria, para o responsável (a RLS limita o acesso). */
export async function Relatorios({ estudanteId }: { estudanteId: string }) {
  const supabase = await criarCliente();
  const dia = hoje();
  const inicios = semanas(dia, SEMANAS_NO_GRAFICO);
  const [anterior, atual] = inicios.slice(-2);
  const desde = `${inicios[0]}T00:00:00-03:00`;

  // o Supabase devolve no máximo 1000 linhas por consulta
  const linhas: Linha[] = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await supabase
      .from("respostas")
      .select("respondida_em, correta, questoes(disciplinas(nome))")
      .eq("estudante_id", estudanteId)
      .gte("respondida_em", desde)
      .order("id")
      .range(i, i + 999);
    if (error) throw new Error(error.message);
    linhas.push(...(data as unknown as Linha[]));
    if (data.length < 1000) break;
  }

  const desdeAnterior = `${anterior}T00:00:00-03:00`;
  const [sessoes, atividades, notas] = await Promise.all([
    supabase.from("sessoes_estudo").select("inicio, segundos").eq("estudante_id", estudanteId).gte("inicio", desdeAnterior),
    supabase.from("atividades").select("concluido_em").eq("estudante_id", estudanteId).gte("concluido_em", desdeAnterior),
    supabase.rpc("notas_simulados", { p_estudante: estudanteId }),
  ]);
  if (sessoes.error || atividades.error || notas.error) throw new Error("Falha ao montar o relatório");

  const respostas: Resposta[] = linhas.map((l) => ({
    data: dataLocal(l.respondida_em),
    disciplina: l.questoes.disciplinas.nome,
    correta: l.correta,
  }));
  const resumo = (no: (data: string) => boolean) => {
    const r = respostas.filter((x) => no(x.data));
    const s = sessoes.data.map((x) => ({ data: dataLocal(x.inicio), segundos: x.segundos })).filter((x) => no(x.data));
    const a = atividades.data.map((x) => dataLocal(x.concluido_em)).filter(no);
    const corrigidas = r.filter((x) => x.correta !== null);
    return {
      segundos: s.reduce((t, x) => t + x.segundos, 0),
      questoes: r.length,
      acerto: pct({ acertos: corrigidas.filter((x) => x.correta).length, total: corrigidas.length }),
      atividades: a.length,
      dias: new Set([...r.map((x) => x.data), ...s.map((x) => x.data), ...a]).size,
    };
  };
  const agora = resumo((d) => d >= atual && d <= dia);
  const antes = resumo((d) => d >= anterior && d < atual);
  const materias = evolucao(respostas, dia, SEMANAS_NO_GRAFICO);
  const simulados = (notas.data as Nota[]).slice(0, 5);

  return (
    <div className="space-y-4">
      <section className="cartao space-y-3">
        <h2 className="text-lg font-bold">Resumo da semana</h2>
        <p className="text-sm text-salvia">
          Últimos 7 dias ({formatarDia(atual)} a {formatarDia(dia)}), comparados com os 7 anteriores.
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <Comparado rotulo="Tempo de estudo" atual={agora.segundos} antes={antes.segundos} mostrar={formatarDuracao} />
          <Comparado rotulo="Dias com estudo" atual={agora.dias} antes={antes.dias} mostrar={String} />
          <Comparado rotulo="Cartões concluídos" atual={agora.atividades} antes={antes.atividades} mostrar={String} />
          <Comparado rotulo="Questões" atual={agora.questoes} antes={antes.questoes} mostrar={String} />
          <Comparado rotulo="Acertos" atual={agora.acerto} antes={antes.acerto} mostrar={(n) => `${n}%`} />
        </div>
      </section>

      <section className="cartao space-y-3">
        <h2 className="text-lg font-bold">Evolução por matéria</h2>
        <p className="text-sm text-salvia">
          Percentual de acertos nas últimas {SEMANAS_NO_GRAFICO} semanas. Passe o mouse ou toque numa barra para ver os números.
        </p>
        {materias.length === 0 && <p className="text-sm text-navy/60">Ainda não há questões corrigidas neste período.</p>}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {materias.map(({ disciplina, serie }) => {
            const ultima = serie.findLast((s) => s.total);
            return (
              <figure key={disciplina} className="space-y-1">
                <figcaption className="flex justify-between gap-2 text-sm">
                  <span className="font-semibold">{disciplina}</span>
                  {ultima && <span>{pct(ultima)}%</span>}
                </figcaption>
                <div className="flex h-24 items-end gap-0.5 border-b border-navy/20">
                  {serie.map((s, i) => {
                    const texto = s.total
                      ? `${formatarDia(s.inicio)}: ${pct(s)}% (${s.acertos} de ${s.total})`
                      : `${formatarDia(s.inicio)}: sem questões`;
                    // nas pontas o balão alinha pela borda para não sair da tela
                    const lado = i < 2 ? "left-0" : i > serie.length - 3 ? "right-0" : "left-1/2 -translate-x-1/2";
                    return (
                      <button key={s.inicio} type="button" aria-label={texto} className="group relative flex h-full flex-1 items-end">
                        {s.total > 0 && (
                          <span
                            className="block w-full rounded-t bg-salvia group-hover:bg-navy group-focus:bg-navy"
                            style={{ height: `${Math.max(pct(s), 2)}%` }}
                          />
                        )}
                        <span className={`pointer-events-none absolute bottom-full z-10 hidden rounded-lg bg-navy px-2 py-1 text-xs whitespace-nowrap text-white group-hover:block group-focus:block ${lado}`}>
                          {texto}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="flex justify-between text-xs text-navy/50">
                  <span>{formatarDia(inicios[0])}</span>
                  <span>{formatarDia(atual)}</span>
                </p>
              </figure>
            );
          })}
        </div>
        {materias.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold text-salvia">Ver em tabela</summary>
            <div className="overflow-x-auto">
              <table className="mt-2 w-full text-left">
                <thead>
                  <tr>
                    <th className="pr-3">Semana de</th>
                    {inicios.map((i) => <th key={i} className="pr-3">{formatarDia(i)}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {materias.map(({ disciplina, serie }) => (
                    <tr key={disciplina} className="border-t border-navy/10">
                      <th className="pr-3 font-semibold">{disciplina}</th>
                      {serie.map((s) => <td key={s.inicio} className="pr-3">{s.total ? `${pct(s)}%` : "–"}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </section>

      <section className="cartao space-y-2">
        <h2 className="text-lg font-bold">Últimos simulados</h2>
        {simulados.length === 0 && <p className="text-sm text-navy/60">Nenhum simulado entregue ainda.</p>}
        {simulados.map((n) => (
          <p key={n.id} className="flex flex-wrap justify-between gap-2 text-sm">
            <span>{formatarDia(dataLocal(n.criado_em))} · IFPE {n.edicao}</span>
            <strong>{pct(n)}% ({n.acertos} de {n.total}) · {formatarDuracao(n.segundos)}</strong>
          </p>
        ))}
      </section>
    </div>
  );
}
