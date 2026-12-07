"use server";

import { revalidatePath } from "next/cache";
import { hoje, somarDias } from "@/lib/datas";
import { criarCliente } from "@/lib/supabase/server";

/** Fonte única do status/dificuldade: usada no conteúdo programático e nos cartões da semana. */
export async function salvarAssunto(assunto: string, status: string, dificuldade: number | null): Promise<boolean> {
  const supabase = await criarCliente();
  const { data: sessao } = await supabase.auth.getClaims();
  const id = sessao?.claims.sub;
  if (!id) return false;

  const { data: antes } = await supabase
    .from("progresso_assuntos")
    .select("status")
    .eq("estudante_id", id)
    .eq("assunto_id", assunto)
    .maybeSingle();

  const { error } = await supabase.from("progresso_assuntos").upsert({
    estudante_id: id,
    assunto_id: assunto,
    status,
    dificuldade,
    atualizado_em: new Date().toISOString(),
  });
  if (error) return false;

  // marcou o assunto como concluído agora: conclui os cartões de estudo dele nesta semana
  if (status === "concluido" && antes?.status !== "concluido") {
    const cartoes = await supabase
      .from("atividades")
      .update({ status: "concluido", concluido_em: new Date().toISOString() })
      .eq("estudante_id", id)
      .eq("assunto_id", assunto)
      .lte("semana", hoje())
      .gt("semana", somarDias(hoje(), -7))
      .eq("tipo", "estudo")
      .neq("status", "concluido");
    if (cartoes.error) return false;
  }

  revalidatePath("/conteudos");
  revalidatePath("/semana");
  return true;
}

export async function salvarProgresso(_: string, form: FormData): Promise<string> {
  const ok = await salvarAssunto(
    String(form.get("assunto")),
    String(form.get("status")),
    Number(form.get("dificuldade")) || null,
  );
  return ok ? "Salvo ✓" : "Não foi possível salvar.";
}
