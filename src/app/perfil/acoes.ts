"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Estado } from "@/app/(conta)/acoes";
import { perfilAtual } from "@/lib/auth";
import { criarCliente } from "@/lib/supabase/server";

export async function salvarNome(_: Estado, form: FormData): Promise<Estado> {
  const perfil = await perfilAtual();
  if (!perfil) redirect("/entrar");
  const nome = String(form.get("nome") ?? "").trim().slice(0, 100);
  if (!nome) return { erro: "Informe seu nome." };

  const supabase = await criarCliente();
  const { error } = await supabase.from("perfis").update({ nome }).eq("id", perfil.id);
  if (error) return { erro: "Não foi possível salvar. Tente novamente." };
  revalidatePath("/", "layout");
  return { aviso: "Nome salvo ✓" };
}

export async function trocarSenha(_: Estado, form: FormData): Promise<Estado> {
  const atual = String(form.get("atual") ?? "");
  const nova = String(form.get("nova") ?? "");
  if (nova.length < 8) return { erro: "A nova senha precisa ter pelo menos 8 caracteres." };

  const supabase = await criarCliente();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) redirect("/entrar");
  // confere a senha atual antes de trocar
  const confere = await supabase.auth.signInWithPassword({ email: data.user.email, password: atual });
  if (confere.error) return { erro: "A senha atual está incorreta." };

  const { error } = await supabase.auth.updateUser({ password: nova });
  if (error) {
    return {
      erro: error.code === "same_password" ? "A nova senha precisa ser diferente da atual." : "Não foi possível trocar a senha.",
    };
  }
  return { aviso: "Senha alterada ✓" };
}
