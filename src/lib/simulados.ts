export type Nota = {
  id: number;
  prova_id: string;
  edicao: string;
  segundos: number;
  criado_em: string;
  acertos: number;
  total: number;
};

export const pct = (n: { acertos: number; total: number }) => (n.total ? Math.round((n.acertos / n.total) * 100) : 0);
