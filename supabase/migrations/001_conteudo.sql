-- Banco de questões (baseado em banco_trilha_if/schema_supabase.sql)

create table public.disciplinas (
  id text primary key,
  nome text not null
);

create table public.assuntos (
  id text primary key,
  disciplina_id text not null references public.disciplinas(id),
  nome text not null,
  descricao text
);

create table public.subassuntos (
  id text primary key,
  assunto_id text not null references public.assuntos(id),
  nome text not null
);

create table public.provas (
  id text primary key,
  slug text not null unique,
  arquivo_origem text not null,
  ano int not null,
  edicao text not null,
  instituicao text,
  titulo text,
  modalidade text,
  data_aplicacao date,
  edital text,
  documento_tipo text not null,
  observacao text,
  total_paginas_pdf int,
  total_questoes_declarado int,
  total_questoes_extraidas int,
  faixas_oficiais jsonb,
  prova_completa boolean not null default false,
  gabarito_status text,
  status_processamento text
);

create table public.textos_base (
  id text primary key,
  prova_id text not null references public.provas(id) on delete cascade,
  ordem int not null,
  rotulos text[],
  conteudo text,
  conteudo_texto text,
  formato text not null,
  transcricao_omitida_motivo text,
  vinculo text,
  paginas int[]
);

create table public.questoes (
  id text primary key,
  prova_id text not null references public.provas(id) on delete cascade,
  numero_original int not null,
  ordem int not null,
  area_oficial text,
  disciplina_id text references public.disciplinas(id),
  assunto_id text references public.assuntos(id),
  subassunto_id text references public.subassuntos(id),
  dificuldade text check (dificuldade in ('fácil','médio','difícil')),
  topico text,
  habilidade text,
  classificacao jsonb,
  enunciado text not null,
  enunciado_texto text not null,
  tem_imagem boolean not null default false,
  tem_imagem_propria boolean not null default false,
  tem_imagem_no_texto_base boolean not null default false,
  extracao jsonb,
  referencia jsonb,
  unique (prova_id, numero_original)
);

create table public.questao_textos_base (
  questao_id text references public.questoes(id) on delete cascade,
  texto_base_id text references public.textos_base(id) on delete cascade,
  primary key (questao_id, texto_base_id)
);

create table public.alternativas (
  id text primary key,
  questao_id text not null references public.questoes(id) on delete cascade,
  letra text not null check (letra in ('A','B','C','D','E')),
  ordem int not null,
  texto text not null,
  texto_plano text not null,
  unique (questao_id, letra)
);

create table public.gabaritos (
  id text primary key,
  questao_id text not null unique references public.questoes(id) on delete cascade,
  alternativa_correta text check (alternativa_correta in ('A','B','C','D','E')),
  alternativa_id text references public.alternativas(id),
  status text not null default 'pendente_conferencia'
    check (status in ('pendente_conferencia','oficial','anulada','divergente')),
  fonte text,
  tipo_gabarito text,
  anulada boolean,
  alterada_apos_recurso boolean,
  observacao text,
  check (status <> 'oficial' or alternativa_correta is not null)
);

create table public.resolucoes (
  id text primary key,
  questao_id text not null references public.questoes(id) on delete cascade,
  texto text not null,
  autor text,
  fonte text,
  status text not null default 'rascunho'
);

create table public.imagens (
  id text primary key,
  prova_id text not null references public.provas(id) on delete cascade,
  questao_id text references public.questoes(id) on delete cascade,
  texto_base_id text references public.textos_base(id) on delete cascade,
  arquivo text not null,
  pagina int,
  bbox_pdf numeric[],
  ordem int,
  tipo text,
  origem text,
  dpi int,
  largura_px int,
  altura_px int,
  descricao text,
  status text
);

create index on public.questoes (prova_id);
create index on public.questoes (disciplina_id);
create index on public.questoes (assunto_id);
create index on public.alternativas (questao_id);
create index on public.imagens (questao_id);
create index on public.imagens (texto_base_id);
