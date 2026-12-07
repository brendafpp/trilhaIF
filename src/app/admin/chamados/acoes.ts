"use server";

import { revalidatePath } from "next/cache";
import { exigirPapel } from "@/lib/auth";
import { SITUACOES } from "@/lib/chamados";
import { criarCliente } from "@/lib/supabase/server";

export async function responderChamado(form: FormData) {
  await exigirPapel("admin");
  const status = String(form.get("status"));
  if (!(status in SITUACOES)) return;
  const resposta = String(form.get("resposta") ?? "").trim().slice(0, 4000) || null;
  const supabase = await criarCliente();
  const { error } = await supabase.from("chamados").update({ status, resposta }).eq("id", Number(form.get("id")));
  if (error) throw new Error("Não foi possível salvar a resposta.");
  revalidatePath("/admin/chamados");
}
