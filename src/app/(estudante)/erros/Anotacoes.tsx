import Link from "next/link";
import { criarCliente } from "@/lib/supabase/server";
import { Anotacao } from "./Anotacao";

type Assunto = { id: string; nome: string; disciplinas: { nome: string } };

/** Um caderno por conteúdo. */
export async function Anotacoes({ assunto }: { assunto: string | null }) {
  const supabase = await criarCliente();
  const [assuntos, notas] = await Promise.all([
    supabase.from("assuntos").select("id, nome, disciplinas(nome)").order("disciplina_id").order("nome"),
    supabase.from("anotacoes").select("assunto_id, texto"),
  ]);
  if (assuntos.error || notas.error) throw new Error("Falha ao carregar as anotações");

  const textos = new Map(notas.data.filter((n) => n.texto.trim()).map((n) => [n.assunto_id, n.texto]));
  const lista = assuntos.data as unknown as Assunto[];
  const atual = lista.find((a) => a.id === assunto);
  const grupos = new Map<string, Assunto[]>();
  for (const a of lista) grupos.set(a.disciplinas.nome, [...(grupos.get(a.disciplinas.nome) ?? []), a]);

  const item = (a: Assunto) => (
    <li key={a.id}>
      <Link
        href={`/erros?aba=anotacoes&assunto=${a.id}`}
        aria-current={a.id === assunto ? "true" : undefined}
        className={`block rounded-lg px-2 py-1 text-sm ${a.id === assunto ? "bg-navy text-white" : "hover:bg-navy/5"}`}
      >
        {a.nome} {textos.has(a.id) && <span aria-label="com anotações">📝</span>}
      </Link>
    </li>
  );

  return (
    <div className="grid items-start gap-4 md:grid-cols-[18rem_1fr]">
      <nav aria-label="Conteúdos" className="cartao max-h-[32rem] space-y-2 overflow-y-auto">
        {textos.size > 0 && (
          <div>
            <h2 className="text-sm font-bold">Meus cadernos</h2>
            <ul>{lista.filter((a) => textos.has(a.id)).map(item)}</ul>
          </div>
        )}
        {[...grupos].map(([disciplina, itens]) => (
          <details key={disciplina} open={disciplina === atual?.disciplinas.nome}>
            <summary className="cursor-pointer text-sm font-semibold text-salvia">{disciplina}</summary>
            <ul>{itens.map(item)}</ul>
          </details>
        ))}
      </nav>
      <section className="cartao space-y-3">
        {atual ? (
          <>
            <h2 className="text-lg font-bold">
              {atual.nome} <span className="selo">{atual.disciplinas.nome}</span>
            </h2>
            <Anotacao key={atual.id} assunto={atual.id} texto={textos.get(atual.id) ?? ""} />
          </>
        ) : (
          <p className="text-sm text-navy/60">Escolha um conteúdo na lista para abrir o caderno dele.</p>
        )}
      </section>
    </div>
  );
}
