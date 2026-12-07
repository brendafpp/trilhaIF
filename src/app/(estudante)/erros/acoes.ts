"use server";

import { revalidatePath } from "next/cache";
import { criarCliente } from "@/lib/supabase/server";

export async function salvarErro(_: string, form: FormData): Promise<string> {
  const supabase = await criarCliente();
  const { data: sessao } = await supabase.auth.getClaims();
  const { error } = await supabase
    .from("caderno_erros")
    .update({
      motivo: String(form.get("motivo") ?? "").trim() || null,
      anotacao: String(form.get("anotacao") ?? "").trim() || null,
      revisado: form.get("revisado") === "on",
    })
    .eq("estudante_id", sessao?.claims.sub ?? "")
    .eq("questao_id", String(form.get("questao")));
  if (error) return "Não foi possível salvar.";
  revalidatePath("/erros");
  return "Salvo ✓";
}

export async function salvarAnotacao(assunto: string, texto: string): Promise<boolean> {
  const supabase = await criarCliente();
  const { error } = await supabase.from("anotacoes").upsert(
    { assunto_id: assunto, texto: texto.slice(0, 10_000), atualizado_em: new Date().toISOString() },
    { onConflict: "estudante_id,assunto_id" },
  );
  if (error) return false;
  revalidatePath("/erros");
  return true;
}
