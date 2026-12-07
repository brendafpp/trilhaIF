import { redirect } from "next/navigation";
import { Navegacao } from "@/components/Navegacao";
import { INICIO, perfilAtual } from "@/lib/auth";
import { SITUACOES, TIPOS, type Chamado } from "@/lib/chamados";
import { dataLocal, formatarDia } from "@/lib/datas";
import { MENUS } from "@/lib/menus";
import { criarCliente } from "@/lib/supabase/server";
import { Formulario } from "./Formulario";

export const metadata = { title: "Ajuda" };

export default async function Ajuda() {
  const perfil = await perfilAtual();
  if (!perfil) redirect("/entrar");
  if (perfil.papel === "admin") redirect(INICIO.admin);

  const supabase = await criarCliente();
  const { data, error } = await supabase.from("chamados").select("*").order("criado_em", { ascending: false }).limit(50);
  if (error) throw new Error(error.message);

  return (
    <>
      <Navegacao nome={perfil.nome} itens={MENUS[perfil.papel]} />
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-6">
        <div>
          <h1 className="text-3xl font-bold">Ajuda</h1>
          <p className="text-salvia">Algo falhou ou você tem uma ideia? Conte para o administrador.</p>
        </div>
        <Formulario />
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Meus chamados</h2>
          {data.length === 0 && <p className="text-sm text-navy/60">Nenhum chamado aberto até agora.</p>}
          {(data as Chamado[]).map((c) => (
            <article key={c.id} className="cartao space-y-2">
              <h3 className="font-bold">{c.titulo}</h3>
              <p className="text-xs text-salvia">
                {TIPOS[c.tipo]} · {formatarDia(dataLocal(c.criado_em))} · <span className="selo">{SITUACOES[c.status]}</span>
              </p>
              <p className="text-sm whitespace-pre-wrap">{c.descricao}</p>
              {c.resposta && (
                <p className="rounded-xl bg-areia/30 p-3 text-sm whitespace-pre-wrap">
                  <strong>Resposta:</strong> {c.resposta}
                </p>
              )}
            </article>
          ))}
        </section>
      </main>
    </>
  );
}
