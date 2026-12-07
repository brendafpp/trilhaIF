import { redirect } from "next/navigation";
import { Navegacao } from "@/components/Navegacao";
import { perfilAtual } from "@/lib/auth";
import { MENUS } from "@/lib/menus";
import { criarCliente } from "@/lib/supabase/server";
import { FormularioNome, FormularioSenha } from "./Formularios";

export const metadata = { title: "Meu perfil" };

const PAPEIS = { estudante: "Estudante", responsavel: "Responsável", admin: "Administrador" };

export default async function Perfil() {
  const perfil = await perfilAtual();
  if (!perfil) redirect("/entrar");
  const supabase = await criarCliente();
  const { data: sessao } = await supabase.auth.getClaims();

  let responsaveis: string[] = [];
  if (perfil.papel === "estudante") {
    const { data, error } = await supabase
      .from("vinculos")
      .select("perfis!vinculos_responsavel_id_fkey(nome)")
      .eq("estudante_id", perfil.id);
    if (error) throw new Error(error.message);
    responsaveis = (data as unknown as { perfis: { nome: string } | null }[]).flatMap((v) => v.perfis?.nome ?? []);
  }
  const inicio = perfil.plano_inicio?.split("-").reverse().join("/");

  return (
    <>
      <Navegacao nome={perfil.nome} itens={MENUS[perfil.papel]} />
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-6">
        <div>
          <h1 className="text-3xl font-bold">Meu perfil</h1>
          <p className="text-salvia">
            {PAPEIS[perfil.papel]} · {String(sessao?.claims.email ?? "")}
          </p>
        </div>

        {perfil.papel === "estudante" && (
          <section className="space-y-2 rounded-2xl bg-areia/30 p-5">
            <p>
              Código para seu responsável: <strong className="text-xl tracking-wider">{perfil.codigo_vinculo}</strong>
            </p>
            <p className="text-sm">
              {responsaveis.length ? `Quem acompanha você: ${responsaveis.join(", ")}` : "Nenhum responsável vinculado ainda."}
            </p>
            <p className="text-sm">{inicio ? `Plano de estudos iniciado em ${inicio}.` : "Plano de estudos ainda não iniciado."}</p>
          </section>
        )}

        <section className="rounded-2xl bg-white p-5">
          <FormularioNome nome={perfil.nome} />
        </section>
        <section className="rounded-2xl bg-white p-5">
          <FormularioSenha />
        </section>
      </main>
    </>
  );
}
