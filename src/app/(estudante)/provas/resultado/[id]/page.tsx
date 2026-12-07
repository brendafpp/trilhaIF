import Link from "next/link";
import { notFound } from "next/navigation";
import { AvisoGabarito } from "@/components/AvisoGabarito";
import { Enunciado } from "@/components/Questao";
import { TextoRico } from "@/components/TextoRico";
import { exigirPapel } from "@/lib/auth";
import { dataLocal, formatarDia, formatarDuracao } from "@/lib/datas";
import { carregarQuestoes } from "@/lib/questoes";
import { criarCliente } from "@/lib/supabase/server";
import { pct, type Nota } from "@/lib/simulados";

export const metadata = { title: "Resultado do simulado" };

type Correcao = {
  questao_id: string;
  ordem: number;
  disciplina: string;
  marcada: string | null;
  gabarito: string | null;
  situacao: string;
  explicacao: string | null;
};

export default async function Resultado({ params }: PageProps<"/provas/resultado/[id]">) {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();
  const perfil = await exigirPapel("estudante");
  const supabase = await criarCliente();
  const [notas, correcao] = await Promise.all([
    supabase.rpc("notas_simulados", { p_estudante: perfil.id }),
    supabase.rpc("correcao_simulado", { p_simulado: id }),
  ]);
  if (notas.error || correcao.error) throw new Error("Falha ao carregar o resultado");
  const todas = notas.data as Nota[];
  const posicao = todas.findIndex((n) => n.id === id);
  if (posicao < 0) notFound();

  const nota = todas[posicao];
  const anteriores = todas.slice(posicao + 1); // a lista vem do mais novo para o mais antigo
  const anterior = anteriores[0];
  const diferenca = anterior ? pct(nota) - pct(anterior) : null;
  const linhas = correcao.data as Correcao[];
  const questoes = new Map((await carregarQuestoes(linhas.map((l) => l.questao_id))).map((q) => [q.id, q]));

  const disciplinas = new Map<string, { acertos: number; total: number }>();
  for (const l of linhas) {
    if (!l.gabarito) continue;
    const d = disciplinas.get(l.disciplina) ?? { acertos: 0, total: 0 };
    d.total++;
    if (l.marcada === l.gabarito) d.acertos++;
    disciplinas.set(l.disciplina, d);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="rounded-2xl bg-navy p-5 text-creme">
        <h1 className="text-2xl font-bold">Simulado IFPE {nota.edicao}</h1>
        <p className="font-display text-4xl font-bold text-areia">{pct(nota)}%</p>
        <p>{nota.acertos} de {nota.total} acertos · tempo: {formatarDuracao(nota.segundos)}</p>
        <p className="text-sm text-creme/80">
          {diferenca === null
            ? "Este é seu primeiro simulado: os próximos serão comparados com ele."
            : `${diferenca > 0 ? `▲ ${diferenca} pontos acima` : diferenca < 0 ? `▼ ${-diferenca} pontos abaixo` : "Igual"} do simulado anterior (IFPE ${anterior.edicao}).`}
        </p>
      </div>

      <section className="cartao space-y-2">
        <h2 className="text-lg font-bold">Por matéria</h2>
        {[...disciplinas].map(([nome, d]) => (
          <p key={nome} className="flex justify-between text-sm">
            <span>{nome}</span>
            <strong>{d.acertos} de {d.total}</strong>
          </p>
        ))}
      </section>

      {anteriores.length > 0 && (
        <section className="cartao space-y-2">
          <h2 className="text-lg font-bold">Simulados anteriores</h2>
          {anteriores.slice(0, 8).map((n) => (
            <Link key={n.id} href={`/provas/resultado/${n.id}`} className="flex justify-between text-sm hover:underline">
              <span>{formatarDia(dataLocal(n.criado_em))} · IFPE {n.edicao}</span>
              <strong>{pct(n)}% · {formatarDuracao(n.segundos)}</strong>
            </Link>
          ))}
        </section>
      )}

      <h2 className="text-xl font-bold">Correção</h2>
      {linhas.map((l, i) => {
        const q = questoes.get(l.questao_id);
        if (!q) return null;
        const acertou = l.gabarito !== null && l.marcada === l.gabarito;
        return (
          <details key={l.questao_id} className="cartao">
            <summary className="cursor-pointer font-semibold">
              Questão {i + 1} ·{" "}
              {!l.gabarito ? "sem correção" : acertou ? "✓ acertou" : l.marcada ? "✗ errou" : "✗ em branco"}
            </summary>
            <div className="mt-3 space-y-3">
              <Enunciado q={q} />
              <ul className="space-y-1 text-sm">
                {q.alternativas.map((a) => (
                  <li
                    key={a.letra}
                    className={`rounded-lg p-2 ${a.letra === l.gabarito ? "bg-salvia/20" : a.letra === l.marcada ? "bg-coral/20" : ""}`}
                  >
                    <strong>{a.letra})</strong> <TextoRico texto={a.texto} />
                    {a.letra === l.gabarito && <strong> ✓ correta</strong>}
                    {a.letra === l.marcada && a.letra !== l.gabarito && <strong> ✗ sua resposta</strong>}
                  </li>
                ))}
              </ul>
              {l.gabarito && <AvisoGabarito situacao={l.situacao} explicacao={l.explicacao} />}
            </div>
          </details>
        );
      })}
      <Link href="/provas" className="botao">Voltar às provas</Link>
    </div>
  );
}
