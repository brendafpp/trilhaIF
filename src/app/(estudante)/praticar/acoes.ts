"use server";

import { criarCliente } from "@/lib/supabase/server";

export type Correcao = {
  situacao: string;
  correta: boolean | null;
  gabarito: string | null;
  explicacao: string | null;
};

export async function responder(questao: string, letra: string): Promise<Correcao | null> {
  if (!/^[A-E]$/.test(letra)) return null;
  const supabase = await criarCliente();
  const { data, error } = await supabase.rpc("responder_questao", { p_questao: questao, p_letra: letra }).single();
  return error ? null : (data as Correcao);
}
