"use server";

import { revalidatePath } from "next/cache";
import { exigirPapel } from "@/lib/auth";
import { criarPlano } from "@/lib/criarPlano";
import { dataValida, hoje, somarDias } from "@/lib/datas";
import { criarCliente } from "@/lib/supabase/server";

export type Resultado = { erro?: string };

const STATUS = ["a_fazer", "em_andamento", "concluido"];

function fim(error: { message: string } | null): Resultado {
  if (error) return { erro: "Não foi possível salvar. Tente novamente." };
  revalidatePath("/semana");
  return {};
}

/** A semana 1 começa hoje. */
export async function iniciarPlano(): Promise<Resultado> {
  const perfil = await exigirPapel("estudante");
  if (!perfil.plano_inicio) {
    try {
      await criarPlano(perfil.id, hoje());
    } catch {
      return { erro: "Não foi possível criar o plano. Tente novamente." };
    }
  }
  revalidatePath("/semana");
  return {};
}

export async function atualizarAtividade(
  id: string,
  mudanca: { status?: string; dia?: number | null; dificuldade?: string },
): Promise<Resultado> {
  const dados: Record<string, unknown> = {};
  if (mudanca.status !== undefined) {
    if (!STATUS.includes(mudanca.status)) return { erro: "Etapa inválida." };
    dados.status = mudanca.status;
    dados.concluido_em = mudanca.status === "concluido" ? new Date().toISOString() : null;
  }
  if (mudanca.dia !== undefined) {
    if (mudanca.dia !== null && !(mudanca.dia >= 1 && mudanca.dia <= 6)) return { erro: "Dia inválido." };
    dados.dia = mudanca.dia;
  }
  if (mudanca.dificuldade !== undefined) dados.dificuldade = mudanca.dificuldade.trim().slice(0, 500) || null;

  const supabase = await criarCliente();
  const { error } = await supabase.from("atividades").update(dados).eq("id", id);
  return fim(error);
}

export async function removerAtividade(id: string): Promise<Resultado> {
  const supabase = await criarCliente();
  const { error } = await supabase.from("atividades").delete().eq("id", id);
  return fim(error);
}

/** Leva o que não foi concluído para a semana seguinte. */
export async function reagendarPendentes(semana: string): Promise<Resultado> {
  if (!dataValida(semana)) return { erro: "Semana inválida." };
  const supabase = await criarCliente();
  const { data: sessao } = await supabase.auth.getClaims();
  const { error } = await supabase
    .from("atividades")
    .update({ semana: somarDias(semana, 7), dia: null, status: "a_fazer" })
    .eq("estudante_id", sessao?.claims.sub ?? "")
    .eq("semana", semana)
    .neq("status", "concluido");
  return fim(error);
}
