"use server";

import { revalidatePath } from "next/cache";
import { TIPOS } from "@/lib/chamados";
import { criarCliente } from "@/lib/supabase/server";

export type Estado = { ok?: boolean; erro?: string; titulo?: string; descricao?: string };

export async function abrirChamado(_: Estado, form: FormData): Promise<Estado> {
  const tipo = String(form.get("tipo"));
  const titulo = String(form.get("titulo") ?? "").trim();
  const descricao = String(form.get("descricao") ?? "").trim();
  // devolve o texto para não se perder quando der errado
  const falha = (erro: string) => ({ erro, titulo, descricao });
  if (!(tipo in TIPOS)) return falha("Escolha o tipo.");
  if (titulo.length < 3 || titulo.length > 120) return falha("O título precisa ter entre 3 e 120 letras.");
  if (!descricao || descricao.length > 4000) return falha("Descreva o que aconteceu (até 4000 letras).");

  const supabase = await criarCliente();
  const { error } = await supabase.from("chamados").insert({ tipo, titulo, descricao });
  if (error) return falha("Não foi possível enviar. Tente novamente.");
  revalidatePath("/ajuda");
  return { ok: true };
}
