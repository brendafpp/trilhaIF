// Plano de estudos de 1 ano: 52 semanas, 5 conteúdos por semana.
// Cada tópico é estudado uma vez e volta como revisão/exercícios — mais vezes quanto mais cai.

export const SEMANAS = 52;
export const POR_SEMANA = 5;

export type Topico = {
  id: string;
  nome: string;
  assunto_id: string;
  disciplina_id: string;
  frequencia: number; // % das provas completas em que o assunto aparece
  questoes: number; // questões do tópico no banco
};

export type ItemPlano = {
  ordem: number;
  semana: number; // 0 a 51
  subassunto_id: string;
  assunto_id: string;
  titulo: string;
  tipo: "estudo" | "exercicios" | "revisao";
};

const peso = (t: Topico) => t.questoes + t.frequencia / 20;

/** Ordem do primeiro estudo: o mais cobrado primeiro, alternando as disciplinas. */
function ordemDeEstudo(topicos: Topico[]): Topico[] {
  const grupos = new Map<string, Topico[]>();
  for (const t of topicos) grupos.set(t.disciplina_id, [...(grupos.get(t.disciplina_id) ?? []), t]);
  return [...grupos.values()]
    .flatMap((lista) =>
      lista
        .sort((a, b) => b.frequencia - a.frequencia || b.questoes - a.questoes || a.id.localeCompare(b.id))
        .map((t, i) => ({ t, posicao: (i + 0.5) / lista.length })),
    )
    .sort((a, b) => a.posicao - b.posicao || peso(b.t) - peso(a.t) || a.t.id.localeCompare(b.t.id))
    .map((x) => x.t);
}

export function montarPlano(topicos: Topico[]): ItemPlano[] {
  if (!topicos.length) return [];
  const total = SEMANAS * POR_SEMANA;
  const lista = ordemDeEstudo(topicos);

  // todos voltam pelo menos uma vez; o restante é repartido pelo peso (maiores restos)
  const extra = Math.max(0, total - 2 * lista.length);
  const soma = lista.reduce((s, t) => s + peso(t), 0) || 1;
  const cotas = lista.map((t) => (extra * peso(t)) / soma);
  const reforcos = cotas.map((c) => 1 + Math.floor(c));
  const sobra = extra - cotas.reduce((s, c) => s + Math.floor(c), 0);
  cotas
    .map((c, i) => [c % 1, i])
    .sort((a, b) => b[0] - a[0] || a[1] - b[1])
    .slice(0, sobra)
    .forEach(([, i]) => reforcos[i]++);

  // conteúdo novo ocupa os primeiros 2/3 do plano; reforços se espalham depois de cada estudo
  const itens = lista.flatMap((t, i) => {
    const inicio = (i * total * (2 / 3)) / lista.length;
    return Array.from({ length: reforcos[i] + 1 }, (_, k) => ({
      t,
      posicao: inicio + ((total - inicio) * k) / (reforcos[i] + 1),
      tipo: k === 0 ? ("estudo" as const) : k % 2 ? ("revisao" as const) : ("exercicios" as const),
    }));
  });

  return itens
    .sort((a, b) => a.posicao - b.posicao)
    .slice(0, total)
    .map(({ t, tipo }, ordem) => ({
      ordem,
      semana: Math.floor(ordem / POR_SEMANA),
      subassunto_id: t.id,
      assunto_id: t.assunto_id,
      titulo: t.nome.slice(0, 120),
      tipo,
    }));
}
