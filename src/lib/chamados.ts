export const TIPOS = { erro: "Erro no sistema", sugestao: "Sugestão" } as const;
export const SITUACOES = { aberto: "Aberto", em_andamento: "Em andamento", resolvido: "Resolvido" } as const;

export type Chamado = {
  id: number;
  tipo: keyof typeof TIPOS;
  titulo: string;
  descricao: string;
  status: keyof typeof SITUACOES;
  resposta: string | null;
  criado_em: string;
};
