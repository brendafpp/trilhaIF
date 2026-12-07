import { cache } from "react";
import { calcularConstancia } from "@/lib/constancia";
import { formatarDuracao, hoje } from "@/lib/datas";
import { criarCliente } from "@/lib/supabase/server";

type Dados = {
  assuntos_total: number;
  assuntos_concluidos: number;
  assuntos_estudando: number;
  respondidas: number;
  acertos: number;
  erros: number;
  segundos: number;
  semana: { segundos: number; respondidas: number; atividades: number; concluidas: number };
  disciplinas: { disciplina: string; acertos: number; erros: number }[];
  dias: string[];
};

const pct = (parte: number, total: number) => (total ? Math.round((parte / total) * 100) : 0);

function Numero({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe?: string }) {
  return (
    <div className="cartao">
      <p className="text-xs font-semibold text-salvia">{rotulo}</p>
      <p className="font-display text-3xl font-bold">{valor}</p>
      {detalhe && <p className="text-xs text-navy/60">{detalhe}</p>}
    </div>
  );
}

function Barra({ valor, rotulo }: { valor: number; rotulo: string }) {
  return (
    <div
      role="progressbar"
      aria-label={rotulo}
      aria-valuenow={valor}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-3 overflow-hidden rounded-full bg-navy/10"
    >
      <div className="h-full rounded-full bg-salvia" style={{ width: `${valor}%` }} />
    </div>
  );
}

export const buscarIndicadores = cache(async (estudanteId: string) => {
  const supabase = await criarCliente();
  const { data, error } = await supabase.rpc("indicadores", { p_estudante: estudanteId });
  if (error) throw new Error(error.message);
  return data as Dados;
});

/** Usado no painel do estudante e no acompanhamento do responsável (RLS limita o acesso). */
export async function Indicadores({ estudanteId }: { estudanteId: string }) {
  const d = await buscarIndicadores(estudanteId);

  const constancia = calcularConstancia(d.dias, hoje());
  const corrigidas = d.acertos + d.erros;
  const progresso = pct(d.assuntos_concluidos, d.assuntos_total);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-navy p-5 text-creme">
        <p className="font-display text-4xl font-bold text-areia">
          <span aria-hidden>🔥</span> {constancia.atual} {constancia.atual === 1 ? "dia" : "dias"}
        </p>
        <p className="text-sm text-creme/80">
          de constância · recorde: {constancia.recorde} · domingo é descanso e não quebra a sequência
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero rotulo="Horas de estudo" valor={formatarDuracao(d.segundos)} />
        <Numero rotulo="Exercícios feitos" valor={String(d.respondidas)} />
        <Numero
          rotulo="Taxa de acertos"
          valor={corrigidas ? `${pct(d.acertos, corrigidas)}%` : "—"}
          detalhe={corrigidas ? `${d.acertos} certas · ${d.erros} erradas` : "Sem respostas corrigidas"}
        />
        <Numero
          rotulo="Assuntos concluídos"
          valor={`${d.assuntos_concluidos}/${d.assuntos_total}`}
          detalhe={`${d.assuntos_estudando} em estudo · ${d.assuntos_total - d.assuntos_concluidos} pendentes`}
        />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <section className="cartao space-y-3">
          <h2 className="text-lg font-bold">Esta semana</h2>
          <p className="text-sm">
            {formatarDuracao(d.semana.segundos)} estudadas · {d.semana.respondidas} exercícios
          </p>
          <p className="text-sm">
            {d.semana.concluidas} de {d.semana.atividades} atividades do cronograma concluídas
          </p>
          <Barra rotulo="Cronograma da semana" valor={pct(d.semana.concluidas, d.semana.atividades)} />
          <p className="pt-2 text-sm">Conteúdo programático: {progresso}%</p>
          <Barra rotulo="Conteúdo programático" valor={progresso} />
        </section>

        <section className="cartao space-y-3">
          <h2 className="text-lg font-bold">Desempenho por disciplina</h2>
          {d.disciplinas.length === 0 && <p className="text-sm text-navy/60">Responda questões para ver aqui.</p>}
          {d.disciplinas.map((x) => {
            const total = x.acertos + x.erros;
            return (
              <div key={x.disciplina}>
                <p className="mb-1 flex justify-between text-sm">
                  <span>{x.disciplina}</span>
                  <span className="font-semibold">{total ? `${pct(x.acertos, total)}%` : "aguardando gabarito"}</span>
                </p>
                <Barra rotulo={x.disciplina} valor={pct(x.acertos, total)} />
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
