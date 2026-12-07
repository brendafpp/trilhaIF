import Link from "next/link";
import { AvisoGabarito } from "@/components/AvisoGabarito";
import { TextoRico } from "@/components/TextoRico";
import { carregarQuestoes } from "@/lib/questoes";
import { criarCliente } from "@/lib/supabase/server";
import { Anotacoes } from "./Anotacoes";
import { Registro } from "./Registro";

export const metadata = { title: "Cadernos" };

function Abas({ atual }: { atual: "erros" | "anotacoes" }) {
  return (
    <>
      <h1 className="text-3xl font-bold">Cadernos</h1>
      <nav className="flex gap-2">
        <Link href="/erros" className={atual === "erros" ? "botao" : "botao-claro"}>Erros</Link>
        <Link href="/erros?aba=anotacoes" className={atual === "anotacoes" ? "botao" : "botao-claro"}>Anotações</Link>
      </nav>
    </>
  );
}

export default async function Cadernos({ searchParams }: PageProps<"/erros">) {
  const { aba, assunto } = await searchParams;
  if (aba === "anotacoes") {
    return (
      <>
        <Abas atual="anotacoes" />
        <Anotacoes assunto={typeof assunto === "string" ? assunto : null} />
      </>
    );
  }
  const supabase = await criarCliente();
  const { data: erros, error } = await supabase
    .from("caderno_erros")
    .select("questao_id, letra_marcada, motivo, anotacao, revisado")
    .order("revisado")
    .order("atualizado_em", { ascending: false })
    .limit(30);
  if (error) throw new Error(error.message);

  const [lista, gabarito] = await Promise.all([
    carregarQuestoes(erros.map((e) => e.questao_id)),
    supabase.rpc("gabarito_dos_erros"),
  ]);
  if (gabarito.error) throw new Error(gabarito.error.message);
  const questoes = new Map(lista.map((q) => [q.id, q]));
  type Gabarito = { questao_id: string; alternativa_correta: string; situacao: string; explicacao: string | null };
  const corretas = new Map((gabarito.data as Gabarito[]).map((g) => [g.questao_id, g]));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Caderno de erros</h1>
        {erros.length > 0 && <Link href="/praticar/quiz?situacao=erradas" className="botao">Refazer questões erradas</Link>}
      </div>
      {erros.length === 0 && <p className="cartao">Nenhum erro registrado ainda.</p>}
      <ul className="space-y-3">
        {erros.map((e) => {
          const q = questoes.get(e.questao_id);
          if (!q) return null;
          const marcada = q.alternativas.find((a) => a.letra === e.letra_marcada);
          const g = corretas.get(q.id);
          const correta = q.alternativas.find((a) => a.letra === g?.alternativa_correta);
          return (
            <li key={e.questao_id} className="cartao space-y-3">
              <div className="flex flex-wrap justify-between gap-2 text-xs font-semibold text-salvia">
                <span>{q.origem} · {q.assunto}</span>
                <span className={`selo ${e.revisado ? "bg-salvia/20" : "bg-coral/25"}`}>
                  {e.revisado ? "Revisado" : "A revisar"}
                </span>
              </div>
              <details>
                <summary className="line-clamp-2 cursor-pointer">
                  <TextoRico texto={q.enunciado} />
                </summary>
                <ul className="mt-2 space-y-1 text-sm">
                  {q.alternativas.map((a) => (
                    <li key={a.letra}><strong>{a.letra})</strong> <TextoRico texto={a.texto} /></li>
                  ))}
                </ul>
              </details>
              <p className="rounded-lg bg-coral/15 p-2 text-sm">
                Marquei <strong>{e.letra_marcada})</strong> {marcada && <TextoRico texto={marcada.texto} />}
              </p>
              {g && correta && (
                <>
                  <p className="rounded-lg bg-salvia/15 p-2 text-sm">
                    Correta: <strong>{correta.letra})</strong> <TextoRico texto={correta.texto} />
                  </p>
                  <AvisoGabarito situacao={g.situacao} explicacao={g.explicacao} />
                </>
              )}
              <Registro questao={e.questao_id} motivo={e.motivo ?? ""} anotacao={e.anotacao ?? ""} revisado={e.revisado} />
            </li>
          );
        })}
      </ul>
    </>
  );
}
