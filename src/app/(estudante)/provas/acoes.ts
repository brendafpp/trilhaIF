"use server";

import { revalidatePath } from "next/cache";
import { criarCliente } from "@/lib/supabase/server";

/** Devolve o id do simulado, ou null se não deu para salvar. */
export async function finalizarSimulado(
  prova: string,
  respostas: Record<string, string>,
  segundos: number,
): Promise<number | null> {
  const supabase = await criarCliente();
  const { data, error } = await supabase.rpc("finalizar_simulado", {
    p_prova: prova,
    p_respostas: respostas,
    p_segundos: Math.round(segundos),
  });
  if (error) return null;
  revalidatePath("/", "layout");
  return data as number;
}
