"use server";

import { revalidatePath } from "next/cache";
import { exigirPapel } from "@/lib/auth";
import { INTERVALOS } from "@/lib/revisoes";
import { criarCliente } from "@/lib/supabase/server";

export async function marcarRevisao(form: FormData) {
  const referencia = String(form.get("referencia") ?? "");
  const intervalo = Number(form.get("intervalo"));
  if (!referencia || !(INTERVALOS as readonly number[]).includes(intervalo)) return;
  const supabase = await criarCliente();
  const { error } = await supabase
    .from("revisoes_feitas")
    .upsert({ referencia, intervalo }, { onConflict: "estudante_id,referencia,intervalo", ignoreDuplicates: true });
  if (error) throw new Error("Não foi possível salvar a revisão.");
  revalidatePath("/painel");
}

export async function salvarMeta(form: FormData) {
  const perfil = await exigirPapel("estudante");
  const horas = Math.round(Number(form.get("horas")));
  if (!(horas >= 1 && horas <= 60)) return;
  const supabase = await criarCliente();
  const { error } = await supabase.from("perfis").update({ meta_horas: horas }).eq("id", perfil.id);
  if (error) throw new Error("Não foi possível salvar a meta.");
  revalidatePath("/painel");
}
