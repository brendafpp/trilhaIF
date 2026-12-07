import Link from "next/link";
import { criarCliente } from "@/lib/supabase/server";
import { Progresso } from "./Progresso";

export const metadata = { title: "Conteúdos" };

type Assunto = {
  id: string;
  nome: string;
  disciplina_id: string;
  disciplina: string;
  questoes: number;
  frequencia: number;
  prioridade: "alta" | "média" | "baixa";
};

const COR = { alta: "bg-coral/30", média: "bg-areia/50", baixa: "bg-creme" };

export default async function Conteudos({ searchParams }: PageProps<"/conteudos">) {
  const { disciplina } = await searchParams;
  const supabase = await criarCliente();
  const { data: sessao } = await supabase.auth.getClaims();
  const [assuntos, progresso, subassuntos] = await Promise.all([
    supabase.from("assuntos_estatisticas").select("*").order("frequencia", { ascending: false }).order("nome"),
    supabase.from("progresso_assuntos").select("assunto_id, status, dificuldade").eq("estudante_id", sessao?.claims.sub ?? ""),
    supabase.from("subassuntos").select("assunto_id, nome").order("nome"),
  ]);
  if (assuntos.error || progresso.error || subassuntos.error) throw new Error("Falha ao carregar conteúdos");

  const lista = assuntos.data as Assunto[];
  const disciplinas = [...new Map(lista.map((a) => [a.disciplina_id, a.disciplina]))].sort((a, b) =>
    a[1].localeCompare(b[1]),
  );
  const escolhida = disciplinas.some(([id]) => id === disciplina) ? disciplina : "todos";
  const meu = new Map(progresso.data.map((p) => [p.assunto_id, p]));

  return (
    <>
      <div>
        <h1 className="text-3xl font-bold">Conteúdo programático</h1>
        <p className="text-salvia">Prioridade calculada pela frequência de cada assunto nas provas completas.</p>
      </div>
      <nav className="flex flex-wrap gap-2">
        {[["todos", "Todos"], ...disciplinas].map(([id, nome]) => (
          <Link key={id} href={`/conteudos?disciplina=${id}`} className={id === escolhida ? "botao" : "botao-claro"}>
            {nome}
          </Link>
        ))}
      </nav>
      <ul className="space-y-3">
        {lista.filter((a) => escolhida === "todos" || a.disciplina_id === escolhida).map((a) => (
          <li key={a.id} className="cartao space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">
                {a.nome}
                {escolhida === "todos" && <span className="ml-2 text-sm font-normal text-salvia">{a.disciplina}</span>}
              </h2>
              <span className={`selo ${COR[a.prioridade]}`}>Prioridade {a.prioridade}</span>
            </div>
            <p className="text-sm text-navy/70">
              {subassuntos.data.filter((s) => s.assunto_id === a.id).map((s) => s.nome).join(" · ")}
            </p>
            <p className="text-sm">
              Aparece em {a.frequencia}% das provas ·{" "}
              <Link href={`/praticar/quiz?assunto=${a.id}`} className="font-semibold text-salvia underline">
                praticar ({a.questoes} {a.questoes === 1 ? "questão" : "questões"})
              </Link>
            </p>
            <Progresso
              assunto={a.id}
              status={meu.get(a.id)?.status ?? "nao_iniciado"}
              dificuldade={meu.get(a.id)?.dificuldade ?? null}
            />
          </li>
        ))}
      </ul>
    </>
  );
}
