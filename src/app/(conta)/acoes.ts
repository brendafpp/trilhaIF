"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { criarCliente } from "@/lib/supabase/server";

export type Estado = { erro?: string; aviso?: string };

const campo = (f: FormData, nome: string) => String(f.get(nome) ?? "").trim();

export async function entrar(_: Estado, form: FormData): Promise<Estado> {
  const supabase = await criarCliente();
  const { error } = await supabase.auth.signInWithPassword({
    email: campo(form, "email"),
    password: String(form.get("senha") ?? ""),
  });
  if (error) {
    return {
      erro:
        error.code === "email_not_confirmed"
          ? "Confirme seu e-mail antes de entrar."
          : "E-mail ou senha incorretos.",
    };
  }
  redirect("/");
}

export async function cadastrar(_: Estado, form: FormData): Promise<Estado> {
  const nome = campo(form, "nome");
  const senha = String(form.get("senha") ?? "");
  if (!nome) return { erro: "Informe seu nome." };
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };

  const supabase = await criarCliente();
  const origem = (await headers()).get("origin") ?? "";
  const { data, error } = await supabase.auth.signUp({
    email: campo(form, "email"),
    password: senha,
    options: {
      data: { nome, papel: campo(form, "papel") === "responsavel" ? "responsavel" : "estudante" },
      emailRedirectTo: `${origem}/auth/callback`,
    },
  });
  if (error) return { erro: "Não foi possível criar a conta. Confira o e-mail e tente novamente." };
  if (!data.session) return { aviso: "Conta criada! Abra o link enviado ao seu e-mail para confirmar." };
  redirect("/");
}

export async function sair() {
  const supabase = await criarCliente();
  await supabase.auth.signOut();
  redirect("/entrar");
}
