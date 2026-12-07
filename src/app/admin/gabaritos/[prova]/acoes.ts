"use server";

import { revalidatePath } from "next/cache";
import { exigirPapel } from "@/lib/auth";
import { criarCliente } from "@/lib/supabase/server";

export type Item = { questao: string; valor: string }; // "A".."E", "X" (anulada) ou "" (pendente)

export async function salvarGabarito(itens: Item[], oficial: boolean, fonte: string): Promise<string> {
  await exigirPapel("admin");
  if (itens.some((i) => !/^[A-EX]?$/.test(i.valor))) return "Há valores inválidos.";
  if (!itens.length) return "Nenhuma alteração para salvar.";
  if (oficial && !fonte.trim()) return "Informe a fonte oficial do gabarito.";

  const supabase = await criarCliente();
  for (const { questao, valor } of itens) {
    const letra = valor && valor !== "X" ? valor : null;
    const { error } = await supabase
      .from("gabaritos")
      .update({
        status: valor === "X" ? "anulada" : letra ? (oficial ? "oficial" : "revisado") : "pendente_conferencia",
        alternativa_correta: letra,
        alternativa_id: letra ? `${questao}_${letra.toLowerCase()}` : null,
        anulada: valor ? valor === "X" : null,
        fonte: valor ? (oficial ? fonte.trim() : "Revisado pelo administrador") : null,
        observacao: null,
        explicacao: null,
      })
      .eq("questao_id", questao);
    if (error) return `Falha ao salvar a partir de ${questao}. Tente novamente.`;
  }
  revalidatePath("/admin/gabaritos", "layout");
  return "Gabarito salvo ✓ As respostas anteriores foram recorrigidas.";
}
