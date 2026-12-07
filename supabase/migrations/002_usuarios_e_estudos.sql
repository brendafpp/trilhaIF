-- Contas, vínculos e dados de estudo

create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 80),
  papel text not null default 'estudante' check (papel in ('estudante','responsavel','admin')),
  codigo_vinculo text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  criado_em timestamptz not null default now()
);

create table public.vinculos (
  responsavel_id uuid not null references public.perfis(id) on delete cascade,
  estudante_id uuid not null references public.perfis(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (responsavel_id, estudante_id)
);

create table public.atividades (
  id uuid primary key default gen_random_uuid(),
  estudante_id uuid not null default auth.uid() references public.perfis(id) on delete cascade,
  semana date not null check (extract(isodow from semana) = 1),
  dia smallint not null check (dia between 1 and 6), -- 1=segunda ... 6=sábado (domingo é descanso)
  titulo text not null check (char_length(titulo) between 1 and 120),
  assunto_id text references public.assuntos(id),
  tipo text not null default 'estudo' check (tipo in ('estudo','exercicios','revisao')),
  status text not null default 'a_fazer' check (status in ('a_fazer','em_andamento','concluido')),
  dificuldade text check (char_length(dificuldade) <= 500),
  concluido_em timestamptz,
  criado_em timestamptz not null default now()
);
create index on public.atividades (estudante_id, semana);

create table public.progresso_assuntos (
  estudante_id uuid not null default auth.uid() references public.perfis(id) on delete cascade,
  assunto_id text not null references public.assuntos(id) on delete cascade,
  status text not null default 'nao_iniciado' check (status in ('nao_iniciado','estudando','concluido')),
  dificuldade smallint check (dificuldade between 1 and 3),
  atualizado_em timestamptz not null default now(),
  primary key (estudante_id, assunto_id)
);

create table public.sessoes_estudo (
  id uuid primary key default gen_random_uuid(),
  estudante_id uuid not null default auth.uid() references public.perfis(id) on delete cascade,
  assunto_id text references public.assuntos(id),
  inicio timestamptz not null,
  segundos int not null check (segundos between 1 and 43200),
  criado_em timestamptz not null default now()
);
create index on public.sessoes_estudo (estudante_id, inicio);

create table public.respostas (
  id bigint generated always as identity primary key,
  estudante_id uuid not null references public.perfis(id) on delete cascade,
  questao_id text not null references public.questoes(id) on delete cascade,
  letra text not null check (letra in ('A','B','C','D','E')),
  correta boolean, -- null: gabarito pendente ou questão anulada
  respondida_em timestamptz not null default now()
);
create index on public.respostas (estudante_id, questao_id);
create index on public.respostas (questao_id);

create table public.caderno_erros (
  estudante_id uuid not null references public.perfis(id) on delete cascade,
  questao_id text not null references public.questoes(id) on delete cascade,
  letra_marcada text not null,
  motivo text check (char_length(motivo) <= 500),
  anotacao text check (char_length(anotacao) <= 4000),
  revisado boolean not null default false,
  atualizado_em timestamptz not null default now(),
  primary key (estudante_id, questao_id)
);
