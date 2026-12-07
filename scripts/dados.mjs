// Converte banco_completo.json nas linhas das tabelas, na ordem de inserção.
const so = (cols) => (o) => Object.fromEntries(cols.split(" ").map((c) => [c, o[c] ?? null]));

export const PASTA_BANCO = "banco_trilha_if/banco_trilha_if";

export function montarTabelas(b) {
  const t = (tabela, linhas) => ({ tabela, linhas });
  return [
    t("disciplinas", b.disciplinas.map(so("id nome"))),
    t("assuntos", b.assuntos.map(so("id disciplina_id nome"))),
    t("subassuntos", b.subassuntos.map(so("id assunto_id nome"))),
    t("provas", b.provas.map(so("id slug arquivo_origem ano edicao instituicao titulo modalidade data_aplicacao edital documento_tipo observacao total_paginas_pdf total_questoes_declarado total_questoes_extraidas faixas_oficiais prova_completa gabarito_status status_processamento"))),
    t("textos_base", b.textos_base.map(so("id prova_id ordem rotulos conteudo conteudo_texto formato transcricao_omitida_motivo vinculo paginas"))),
    t("questoes", b.questoes.map(so("id prova_id numero_original ordem area_oficial disciplina_id assunto_id subassunto_id dificuldade topico habilidade classificacao enunciado enunciado_texto tem_imagem tem_imagem_propria tem_imagem_no_texto_base extracao referencia"))),
    t("questao_textos_base", b.questoes.flatMap((q) => q.textos_base_ids.map((id) => ({ questao_id: q.id, texto_base_id: id })))),
    t("alternativas", b.alternativas.map(so("id questao_id letra ordem texto texto_plano"))),
    t("gabaritos", b.gabaritos.map(so("id questao_id alternativa_correta alternativa_id status fonte tipo_gabarito anulada alterada_apos_recurso observacao"))),
    t("resolucoes", b.resolucoes.map(so("id questao_id texto autor fonte status"))),
    t("imagens", b.imagens.map(so("id prova_id questao_id texto_base_id arquivo pagina bbox_pdf ordem tipo origem dpi largura_px altura_px descricao status"))),
  ];
}
