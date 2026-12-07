"use server";

import { revalidatePath } from "next/cache";
import { criarCliente } from "@/lib/supabase/server";

export async function vincular(_: string, form: FormData): Promise<string> {
  const supabase = await criarCliente();
  const { data, error } = await supabase.rpc("vincular_estudante", {
    p_codigo: String(form.get("codigo") ?? ""),
  });
  if (error) return "Código não encontrado.";
  revalidatePath("/responsavel");
  return `${data} vinculado(a) ✓`;
}
