"use server";

import { revalidatePath } from "next/cache";
import { criarCliente } from "@/lib/supabase/server";

export async function salvarSessao(inicio: number, segundos: number, assunto: string): Promise<boolean> {
  const duracao = Math.min(Math.round(segundos), 43200);
  if (!Number.isFinite(inicio) || !(duracao >= 1)) return false;
  const supabase = await criarCliente();
  const { error } = await supabase.from("sessoes_estudo").insert({
    inicio: new Date(inicio).toISOString(),
    segundos: duracao,
    assunto_id: assunto || null,
  });
  if (!error) {
    revalidatePath("/cronometro");
    revalidatePath("/painel");
  }
  return !error;
}
