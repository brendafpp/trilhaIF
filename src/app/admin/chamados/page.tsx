import Link from "next/link";
import { exigirPapel } from "@/lib/auth";
import { SITUACOES, TIPOS, type Chamado } from "@/lib/chamados";
import { dataLocal, formatarDia } from "@/lib/datas";
import { criarCliente } from "@/lib/supabase/server";
import { responderChamado } from "./acoes";

export const metadata = { title: "Feedback e erros" };

const PAPEIS: Record<string, string> = { estudante: "Estudante", responsavel: "Responsável" };

export default async function Chamados({ searchParams }: PageProps<"/admin/chamados">) {
  await exigirPapel("admin");
  const resolvidos = (await searchParams).ver === "resolvidos";
  const supabase = await criarCliente();
  const consulta = supabase.from("chamados").select("*, perfis(nome, papel)").order("criado_em", { ascending: false }).limit(100);
  const { data, error } = await (resolvidos ? consulta.eq("status", "resolvido") : consulta.neq("status", "resolvido"));
  if (error) throw new Error(error.message);
  const lista = data as unknown as (Chamado & { perfis: { nome: string; papel: string } })[];

  return (
    <>
      <h1 className="text-3xl font-bold">Feedback e erros</h1>
      <nav className="flex gap-2">
        <Link href="/admin/chamados" className={resolvidos ? "botao-claro" : "botao"}>Pendentes</Link>
        <Link href="/admin/chamados?ver=resolvidos" className={resolvidos ? "botao" : "botao-claro"}>Resolvidos</Link>
      </nav>
      {lista.length === 0 && <p className="text-sm text-navy/60">Nenhum chamado aqui.</p>}
      {lista.map((c) => (
        <article key={c.id} className="cartao space-y-2">
          <h2 className="text-lg font-bold">{c.titulo}</h2>
          <p className="text-xs text-salvia">
            {TIPOS[c.tipo]} · {c.perfis.nome} ({PAPEIS[c.perfis.papel] ?? c.perfis.papel}) · {formatarDia(dataLocal(c.criado_em))}
          </p>
          <p className="text-sm whitespace-pre-wrap">{c.descricao}</p>
          <form action={responderChamado} className="space-y-2">
            <input type="hidden" name="id" value={c.id} />
            <textarea
              name="resposta"
              defaultValue={c.resposta ?? ""}
              maxLength={4000}
              rows={3}
              aria-label={`Resposta para ${c.titulo}`}
              placeholder="Resposta para quem abriu (opcional)"
              className="campo"
            />
            <div className="flex flex-wrap gap-2">
              <select name="status" defaultValue={c.status} aria-label="Situação" className="campo !w-auto">
                {Object.entries(SITUACOES).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
              </select>
              <button className="botao">Salvar</button>
            </div>
          </form>
        </article>
      ))}
    </>
  );
}
