import Link from "next/link";
import { Indicadores } from "@/components/Indicadores";
import { Navegacao } from "@/components/Navegacao";
import { Relatorios } from "@/components/Relatorios";
import { exigirPapel } from "@/lib/auth";
import { MENUS } from "@/lib/menus";
import { criarCliente } from "@/lib/supabase/server";
import { Vincular } from "./Vincular";

export const metadata = { title: "Acompanhamento" };

export default async function Responsavel({ searchParams }: PageProps<"/responsavel">) {
  const perfil = await exigirPapel("responsavel");
  const { estudante } = await searchParams;
  const supabase = await criarCliente();
  const { data, error } = await supabase
    .from("vinculos")
    .select("estudante_id, perfis!vinculos_estudante_id_fkey(nome)")
    .eq("responsavel_id", perfil.id);
  if (error) throw new Error(error.message);
  const vinculados = (data as unknown as { estudante_id: string; perfis: { nome: string } }[]).map((v) => ({
    id: v.estudante_id,
    nome: v.perfis.nome,
  }));
  const atual = vinculados.find((v) => v.id === estudante) ?? vinculados[0];

  return (
    <>
      <Navegacao nome={perfil.nome} itens={MENUS.responsavel} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <h1 className="text-3xl font-bold">Acompanhamento</h1>
        {vinculados.length > 1 && (
          <nav className="flex flex-wrap gap-2">
            {vinculados.map((v) => (
              <Link key={v.id} href={`/responsavel?estudante=${v.id}`} className={v.id === atual?.id ? "botao" : "botao-claro"}>
                {v.nome}
              </Link>
            ))}
          </nav>
        )}
        {atual && (
          <>
            <h2 className="text-xl font-bold">{atual.nome}</h2>
            <Indicadores estudanteId={atual.id} />
            <Relatorios estudanteId={atual.id} />
          </>
        )}
        <Vincular />
      </main>
    </>
  );
}
