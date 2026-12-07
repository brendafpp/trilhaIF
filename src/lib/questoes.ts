import { criarCliente } from "./supabase/server";

export type Figura = { url: string; alt: string };

export type Questao = {
  id: string;
  origem: string;
  assunto: string;
  enunciado: string;
  alternativas: { letra: string; texto: string }[];
  textos: { id: string; conteudo: string | null; figuras: Figura[] }[];
  figuras: Figura[];
  recortes: Figura[];
};

type Imagem = { arquivo: string; tipo: string; ordem: number | null };

type Linha = {
  id: string;
  numero_original: number;
  enunciado: string;
  provas: { edicao: string };
  disciplinas: { nome: string };
  assuntos: { nome: string };
  alternativas: { letra: string; texto: string }[];
  imagens: Imagem[];
  questao_textos_base: {
    textos_base: { id: string; ordem: number; conteudo: string | null; imagens: Imagem[] };
  }[];
};

const porOrdem = (a: { ordem: number | null }, b: { ordem: number | null }) => (a.ordem ?? 0) - (b.ordem ?? 0);

/** Carrega questões completas, na ordem dos ids, com URLs temporárias das imagens. */
export async function carregarQuestoes(ids: string[]): Promise<Questao[]> {
  if (!ids.length) return [];
  const supabase = await criarCliente();
  const { data, error } = await supabase
    .from("questoes")
    .select(
      `id, numero_original, enunciado,
       provas(edicao), disciplinas(nome), assuntos(nome),
       alternativas(letra, texto),
       imagens(arquivo, tipo, ordem),
       questao_textos_base(textos_base(id, ordem, conteudo, imagens(arquivo, tipo, ordem)))`,
    )
    .in("id", ids);
  if (error) throw new Error(error.message);
  const linhas = data as unknown as Linha[];

  const arquivos = linhas.flatMap((q) => [
    ...q.imagens.map((i) => i.arquivo),
    ...q.questao_textos_base.flatMap((t) => t.textos_base.imagens.map((i) => i.arquivo)),
  ]);
  const urls = new Map<string, string>();
  if (arquivos.length) {
    const { data: assinadas } = await supabase.storage.from("banco").createSignedUrls([...new Set(arquivos)], 60 * 60 * 4);
    assinadas?.forEach((a) => a.path && a.signedUrl && urls.set(a.path, a.signedUrl));
  }
  const figuras = (lista: Imagem[], alt: string) =>
    [...lista].sort(porOrdem).map((i) => ({ url: urls.get(i.arquivo) ?? "", alt })).filter((f) => f.url);

  const mapa = new Map(
    linhas.map((q) => [
      q.id,
      {
        id: q.id,
        origem: `IFPE ${q.provas.edicao} · questão ${q.numero_original}`,
        assunto: `${q.disciplinas.nome} · ${q.assuntos.nome}`,
        enunciado: q.enunciado,
        alternativas: [...q.alternativas].sort((a, b) => a.letra.localeCompare(b.letra)),
        textos: q.questao_textos_base
          .map((t) => t.textos_base)
          .sort(porOrdem)
          .map((t) => ({ id: t.id, conteudo: t.conteudo, figuras: figuras(t.imagens, "Texto de apoio da questão") })),
        figuras: figuras(q.imagens.filter((i) => i.tipo !== "recorte_questao"), "Figura da questão"),
        recortes: figuras(q.imagens.filter((i) => i.tipo === "recorte_questao"), "Questão como no caderno original"),
      } satisfies Questao,
    ]),
  );
  return ids.flatMap((id) => mapa.get(id) ?? []);
}
