import Link from "next/link";
import { carregarQuestoes } from "@/lib/questoes";
import { criarCliente } from "@/lib/supabase/server";
import { Quiz } from "./Quiz";

export const metadata = { title: "Quiz" };

export default async function PaginaQuiz({ searchParams }: PageProps<"/praticar/quiz">) {
  const p = await searchParams;
  const um = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : null);
  const supabase = await criarCliente();

  let ids: string[];
  const prova = um(p.prova);
  if (prova) {
    // prova inteira, na ordem original
    const { data, error } = await supabase.from("questoes").select("id").eq("prova_id", prova).order("ordem");
    if (error) throw new Error(error.message);
    ids = data.map((q) => q.id);
  } else {
    const { data, error } = await supabase.rpc("sortear_questoes", {
      p_disciplina: um(p.disciplina),
      p_assunto: um(p.assunto),
      p_ano: Number(um(p.ano)) || null,
      p_dificuldade: um(p.dificuldade),
      p_situacao: um(p.situacao),
      p_limite: Number(um(p.quantidade)) || 10,
    });
    if (error) throw new Error(error.message);
    ids = data as string[];
  }

  const questoes = await carregarQuestoes(ids);
  if (!questoes.length) {
    return (
      <div className="cartao space-y-3 text-center">
        <p>Nenhuma questão com esses filtros.</p>
        <Link href="/praticar" className="botao">Mudar filtros</Link>
      </div>
    );
  }
  return <Quiz key={JSON.stringify(p)} questoes={questoes} />;
}
