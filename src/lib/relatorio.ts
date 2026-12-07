import { somarDias } from "./datas.ts";

export type Resposta = { data: string; disciplina: string; correta: boolean | null };

/** Primeiro dia de cada bloco de 7 dias; o último bloco termina hoje. */
export const semanas = (hoje: string, quantas: number) =>
  Array.from({ length: quantas }, (_, i) => somarDias(hoje, -7 * (quantas - i) + 1));

/** Acertos por disciplina em cada bloco de 7 dias. */
export function evolucao(respostas: Resposta[], hoje: string, quantas = 8) {
  const inicios = semanas(hoje, quantas);
  const porDisciplina = new Map<string, { inicio: string; acertos: number; total: number }[]>();
  for (const r of respostas) {
    if (r.correta === null || r.data < inicios[0] || r.data > hoje) continue;
    let serie = porDisciplina.get(r.disciplina);
    if (!serie) porDisciplina.set(r.disciplina, (serie = inicios.map((inicio) => ({ inicio, acertos: 0, total: 0 }))));
    const bloco = serie.findLast((s) => s.inicio <= r.data)!;
    bloco.total++;
    if (r.correta) bloco.acertos++;
  }
  return [...porDisciplina].sort(([a], [b]) => a.localeCompare(b)).map(([disciplina, serie]) => ({ disciplina, serie }));
}
