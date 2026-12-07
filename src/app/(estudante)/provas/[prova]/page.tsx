import { notFound } from "next/navigation";
import { exigirPapel } from "@/lib/auth";
import { carregarQuestoes } from "@/lib/questoes";
import { criarCliente } from "@/lib/supabase/server";
import { Simulado } from "./Simulado";

export const metadata = { title: "Simulado" };

export default async function PaginaSimulado({ params }: PageProps<"/provas/[prova]">) {
  const { prova } = await params;
  const perfil = await exigirPapel("estudante");
  const supabase = await criarCliente();
  const [info, ids] = await Promise.all([
    supabase.from("provas").select("edicao").eq("id", prova).maybeSingle(),
    supabase.from("questoes").select("id").eq("prova_id", prova).order("ordem"),
  ]);
  if (info.error || ids.error) throw new Error("Falha ao carregar a prova");
  if (!info.data) notFound();

  const questoes = await carregarQuestoes(ids.data.map((q) => q.id));
  return <Simulado key={prova} usuario={perfil.id} prova={prova} titulo={`IFPE ${info.data.edicao}`} questoes={questoes} />;
}
