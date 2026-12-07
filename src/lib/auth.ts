import { redirect } from "next/navigation";
import { cache } from "react";
import { criarCliente } from "./supabase/server";

export type Papel = "estudante" | "responsavel" | "admin";
export type Perfil = { id: string; nome: string; papel: Papel; codigo_vinculo: string; plano_inicio: string | null; meta_horas: number };

export const INICIO: Record<Papel, string> = {
  estudante: "/painel",
  responsavel: "/responsavel",
  admin: "/admin",
};

export const perfilAtual = cache(async (): Promise<Perfil | null> => {
  const supabase = await criarCliente();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  const { data: perfil, error } = await supabase
    .from("perfis")
    .select("*")
    .eq("id", data.claims.sub)
    .single();
  if (error) throw new Error(`Não foi possível carregar seu perfil: ${error.message}`);
  return perfil as Perfil;
});

/** Garante o papel; quem não tem é levado para a própria área. */
export async function exigirPapel(papel: Papel): Promise<Perfil> {
  const perfil = await perfilAtual();
  if (!perfil) redirect("/entrar");
  if (perfil.papel !== papel) redirect(INICIO[perfil.papel]);
  return perfil;
}
