import { somarDias } from "./datas";
import { montarPlano, type Topico } from "./plano";
import { criarCliente } from "./supabase/server";

/** Cria o plano do estudante a partir da semana informada. Pode ser chamado mais de uma vez. */
export async function criarPlano(estudanteId: string, primeiraSemana: string) {
  const supabase = await criarCliente();
  const [sub, estatisticas, questoes] = await Promise.all([
    supabase.from("subassuntos").select("id, nome, assunto_id, assuntos(disciplina_id)"),
    supabase.from("assuntos_estatisticas").select("id, frequencia"),
    supabase.from("questoes").select("subassunto_id").range(0, 999),
  ]);
  if (sub.error || estatisticas.error || questoes.error) throw new Error("Falha ao montar o plano de estudos");

  const frequencia = new Map(estatisticas.data.map((a) => [a.id, a.frequencia as number]));
  const contagem = new Map<string, number>();
  for (const q of questoes.data) contagem.set(q.subassunto_id, (contagem.get(q.subassunto_id) ?? 0) + 1);

  const topicos: Topico[] = (
    sub.data as unknown as { id: string; nome: string; assunto_id: string; assuntos: { disciplina_id: string } }[]
  ).map((s) => ({
    id: s.id,
    nome: s.nome,
    assunto_id: s.assunto_id,
    disciplina_id: s.assuntos.disciplina_id,
    frequencia: frequencia.get(s.assunto_id) ?? 0,
    questoes: contagem.get(s.id) ?? 0,
  }));
  if (!topicos.length) return;

  const { error } = await supabase.from("atividades").upsert(
    montarPlano(topicos).map((i) => ({
      estudante_id: estudanteId,
      plano_ordem: i.ordem,
      semana: somarDias(primeiraSemana, i.semana * 7),
      dia: null,
      titulo: i.titulo,
      tipo: i.tipo,
      assunto_id: i.assunto_id,
      subassunto_id: i.subassunto_id,
    })),
    { onConflict: "estudante_id,plano_ordem", ignoreDuplicates: true },
  );
  if (error) throw new Error(`Falha ao salvar o plano de estudos: ${error.message}`);

  const marca = await supabase.from("perfis").update({ plano_inicio: primeiraSemana }).eq("id", estudanteId);
  if (marca.error) throw new Error("Falha ao salvar o plano de estudos");
}
