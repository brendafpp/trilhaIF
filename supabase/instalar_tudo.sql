-- Gerado a partir de supabase/migrations (instalação nova).
begin;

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

-- Funções auxiliares, correção automática, permissões e RLS

create function public.eh_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis where id = auth.uid() and papel = 'admin');
$$;

create function public.acompanha(p_estudante uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.vinculos
                 where responsavel_id = auth.uid() and estudante_id = p_estudante);
$$;

-- Cria o perfil no cadastro. Ninguém consegue se cadastrar como admin.
create function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id, nome, papel) values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'nome'), ''), 'Estudante'), 80),
    case when new.raw_user_meta_data->>'papel' = 'responsavel' then 'responsavel' else 'estudante' end
  );
  return new;
end $$;

create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.novo_usuario();

create function public.definir_papel(p_usuario uuid, p_papel text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_admin() then raise exception 'Apenas administradores'; end if;
  if p_usuario = auth.uid() then raise exception 'Você não pode alterar o próprio papel'; end if;
  update public.perfis set papel = p_papel where id = p_usuario;
end $$;

create function public.vincular_estudante(p_codigo text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_nome text;
begin
  if not exists (select 1 from public.perfis where id = auth.uid() and papel = 'responsavel') then
    raise exception 'Apenas responsáveis podem vincular estudantes';
  end if;
  select id, nome into v_id, v_nome from public.perfis
   where codigo_vinculo = upper(trim(p_codigo)) and papel = 'estudante';
  if v_id is null then raise exception 'Código não encontrado'; end if;
  insert into public.vinculos (responsavel_id, estudante_id) values (auth.uid(), v_id)
  on conflict do nothing;
  return v_nome;
end $$;

-- Única forma de o estudante registrar respostas: a correção é feita no banco.
create function public.responder_questao(p_questao text, p_letra text)
returns table (situacao text, correta boolean, gabarito text)
language plpgsql security definer set search_path = '' as $$
declare v_status text; v_letra text; v_correta boolean;
begin
  if auth.uid() is null then raise exception 'Não autenticado'; end if;
  select g.status, g.alternativa_correta into v_status, v_letra
    from public.gabaritos g where g.questao_id = p_questao;
  if v_status = 'oficial' then v_correta := (p_letra = v_letra); end if;
  insert into public.respostas (estudante_id, questao_id, letra, correta)
  values (auth.uid(), p_questao, p_letra, v_correta);
  return query select
    coalesce(v_status, 'pendente_conferencia'),
    v_correta,
    case when v_status = 'oficial' then v_letra end;
end $$;

-- Resposta correta, só das questões que estão no caderno de erros de quem chama.
create function public.gabarito_dos_erros()
returns table (questao_id text, alternativa_correta text)
language sql stable security definer set search_path = '' as $$
  select g.questao_id, g.alternativa_correta
    from public.gabaritos g
    join public.caderno_erros c on c.questao_id = g.questao_id
   where c.estudante_id = auth.uid() and g.status = 'oficial';
$$;

create function public.atualizar_caderno_erros() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.correta = false then
    insert into public.caderno_erros (estudante_id, questao_id, letra_marcada)
    values (new.estudante_id, new.questao_id, new.letra)
    on conflict (estudante_id, questao_id)
    do update set letra_marcada = excluded.letra_marcada, revisado = false, atualizado_em = now();
  elsif tg_op = 'UPDATE' and old.correta = false then
    -- gabarito corrigido: remove o erro indevido, se não houver anotações
    delete from public.caderno_erros c
     where c.estudante_id = new.estudante_id and c.questao_id = new.questao_id
       and c.motivo is null and c.anotacao is null
       and not exists (select 1 from public.respostas r
                       where r.estudante_id = new.estudante_id and r.questao_id = new.questao_id
                         and r.correta = false);
  end if;
  return new;
end $$;

create trigger ao_responder after insert or update of correta on public.respostas
  for each row execute function public.atualizar_caderno_erros();

-- Quando o gabarito é lançado ou corrigido, as respostas anteriores são recorrigidas.
create function public.recorrigir() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.respostas r
     set correta = case when new.status = 'oficial' then r.letra = new.alternativa_correta end
   where r.questao_id = new.questao_id;
  return new;
end $$;

create trigger ao_alterar_gabarito after insert or update on public.gabaritos
  for each row execute function public.recorrigir();

-- Permissões ---------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['disciplinas','assuntos','subassuntos','provas','textos_base','questoes',
    'questao_textos_base','alternativas','gabaritos','resolucoes','imagens','perfis','vinculos',
    'atividades','progresso_assuntos','sessoes_estudo','respostas','caderno_erros']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;

  -- conteúdo: leitura para usuários logados, escrita só para admin
  foreach t in array array['disciplinas','assuntos','subassuntos','provas','textos_base','questoes',
    'questao_textos_base','alternativas','imagens','resolucoes','gabaritos']
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy admin_total on public.%I for all to authenticated using (public.eh_admin()) with check (public.eh_admin())', t);
    if t not in ('gabaritos', 'resolucoes') then
      execute format('create policy leitura on public.%I for select to authenticated using (true)', t);
    end if;
  end loop;

  -- dados do estudante: dono lê e escreve; responsável vinculado só lê
  foreach t in array array['atividades','progresso_assuntos','sessoes_estudo']
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy dono on public.%I for all to authenticated using (estudante_id = auth.uid()) with check (estudante_id = auth.uid())', t);
    execute format('create policy responsavel_le on public.%I for select to authenticated using (public.acompanha(estudante_id))', t);
  end loop;
end $$;

create policy leitura_publicada on public.resolucoes for select to authenticated using (status = 'publicada');

grant select on public.respostas to authenticated;
create policy le on public.respostas for select to authenticated
  using (estudante_id = auth.uid() or public.acompanha(estudante_id));

-- o caderno de erros é privado do estudante
grant select, delete on public.caderno_erros to authenticated;
grant update (motivo, anotacao, revisado) on public.caderno_erros to authenticated;
create policy dono on public.caderno_erros for all to authenticated
  using (estudante_id = auth.uid()) with check (estudante_id = auth.uid());

grant select on public.perfis to authenticated;
grant update (nome) on public.perfis to authenticated;
create policy le on public.perfis for select to authenticated using (
  id = auth.uid() or public.eh_admin() or public.acompanha(id)
  or exists (select 1 from public.vinculos v where v.responsavel_id = perfis.id and v.estudante_id = auth.uid())
);
create policy edita on public.perfis for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

grant select, delete on public.vinculos to authenticated;
create policy le on public.vinculos for select to authenticated
  using (responsavel_id = auth.uid() or estudante_id = auth.uid());
create policy remove on public.vinculos for delete to authenticated
  using (responsavel_id = auth.uid() or estudante_id = auth.uid());

revoke execute on all functions in schema public from public, anon;
grant execute on function public.eh_admin(), public.acompanha(uuid), public.definir_papel(uuid, text),
  public.vincular_estudante(text), public.responder_questao(text, text),
  public.gabarito_dos_erros() to authenticated;

-- Consultas agregadas. São "security invoker": respeitam as políticas RLS de quem chama.

-- Frequência de cada assunto nas provas completas -> base da prioridade
create view public.assuntos_estatisticas with (security_invoker = true) as
with total as (select count(*)::numeric as n from public.provas where prova_completa)
select a.id, a.nome, a.descricao, a.disciplina_id, d.nome as disciplina,
       count(q.id)::int as questoes,
       count(distinct q.prova_id) filter (where p.prova_completa)::int as provas_com_assunto,
       coalesce(round(count(distinct q.prova_id) filter (where p.prova_completa) / nullif(t.n, 0) * 100), 0)::int as frequencia,
       case
         when count(distinct q.prova_id) filter (where p.prova_completa) >= t.n * 0.6 then 'alta'
         when count(distinct q.prova_id) filter (where p.prova_completa) >= t.n * 0.3 then 'média'
         else 'baixa'
       end as prioridade
from public.assuntos a
join public.disciplinas d on d.id = a.disciplina_id
left join public.questoes q on q.assunto_id = a.id
left join public.provas p on p.id = q.prova_id
cross join total t
group by a.id, d.nome, t.n;

revoke all on public.assuntos_estatisticas from anon, authenticated;
grant select on public.assuntos_estatisticas to authenticated, service_role;

create function public.indicadores(p_estudante uuid) returns jsonb
language sql stable set search_path = '' as $$
  with fuso as (select 'America/Recife'::text as tz),
  inicio_semana as (select date_trunc('week', now() at time zone tz)::date as d from fuso),
  dias as (
    select (respondida_em at time zone tz)::date as d from public.respostas, fuso where estudante_id = p_estudante
    union
    select (inicio at time zone tz)::date from public.sessoes_estudo, fuso where estudante_id = p_estudante and segundos >= 60
    union
    select (concluido_em at time zone tz)::date from public.atividades, fuso
     where estudante_id = p_estudante and concluido_em is not null
  )
  select jsonb_build_object(
    'assuntos_total', (select count(*) from public.assuntos),
    'assuntos_concluidos', (select count(*) from public.progresso_assuntos where estudante_id = p_estudante and status = 'concluido'),
    'assuntos_estudando', (select count(*) from public.progresso_assuntos where estudante_id = p_estudante and status = 'estudando'),
    'respondidas', (select count(*) from public.respostas where estudante_id = p_estudante),
    'acertos', (select count(*) from public.respostas where estudante_id = p_estudante and correta),
    'erros', (select count(*) from public.respostas where estudante_id = p_estudante and not correta),
    'segundos', (select coalesce(sum(segundos), 0) from public.sessoes_estudo where estudante_id = p_estudante),
    'semana', jsonb_build_object(
      'segundos', (select coalesce(sum(segundos), 0) from public.sessoes_estudo, fuso, inicio_semana s
                    where estudante_id = p_estudante and (inicio at time zone tz)::date >= s.d),
      'respondidas', (select count(*) from public.respostas, fuso, inicio_semana s
                    where estudante_id = p_estudante and (respondida_em at time zone tz)::date >= s.d),
      'atividades', (select count(*) from public.atividades, inicio_semana s where estudante_id = p_estudante and semana = s.d),
      'concluidas', (select count(*) from public.atividades, inicio_semana s where estudante_id = p_estudante and semana = s.d and status = 'concluido')
    ),
    'disciplinas', (select coalesce(jsonb_agg(x order by x.disciplina), '[]'::jsonb) from (
        select d.nome as disciplina,
               count(*) filter (where r.correta) as acertos,
               count(*) filter (where not r.correta) as erros
          from public.respostas r
          join public.questoes q on q.id = r.questao_id
          join public.disciplinas d on d.id = q.disciplina_id
         where r.estudante_id = p_estudante
         group by d.nome) x),
    'dias', (select coalesce(jsonb_agg(d order by d), '[]'::jsonb) from dias)
  );
$$;

create function public.sortear_questoes(
  p_disciplina text default null, p_assunto text default null, p_ano int default null,
  p_dificuldade text default null, p_situacao text default null, p_limite int default 10
) returns setof text
language sql volatile set search_path = '' as $$
  select q.id
    from public.questoes q
    join public.provas p on p.id = q.prova_id
   where (p_disciplina is null or q.disciplina_id = p_disciplina)
     and (p_assunto is null or q.assunto_id = p_assunto)
     and (p_ano is null or p.ano = p_ano)
     and (p_dificuldade is null or q.dificuldade = p_dificuldade)
     and (p_situacao is distinct from 'ineditas' or not exists (
           select 1 from public.respostas r where r.questao_id = q.id and r.estudante_id = auth.uid()))
     and (p_situacao is distinct from 'erradas' or exists (
           select 1 from public.respostas r where r.questao_id = q.id and r.estudante_id = auth.uid() and r.correta = false))
   order by random()
   limit least(greatest(p_limite, 1), 50);
$$;

revoke execute on function public.indicadores(uuid), public.sortear_questoes(text, text, int, text, text, int) from public, anon;
grant execute on function public.indicadores(uuid), public.sortear_questoes(text, text, int, text, text, int) to authenticated;

-- Bucket privado com imagens e PDFs das provas
insert into storage.buckets (id, name, public) values ('banco', 'banco', false)
on conflict (id) do nothing;

create policy banco_leitura on storage.objects for select to authenticated using (bucket_id = 'banco');
create policy banco_admin on storage.objects for all to authenticated
  using (bucket_id = 'banco' and public.eh_admin()) with check (bucket_id = 'banco' and public.eh_admin());

-- Plano de estudos de 75 semanas e gabarito gerado por IA

-- Cronograma: cartão sem dia = ainda em "Conteúdos da semana"
alter table public.atividades alter column dia drop not null;
-- a semana começa no dia em que o plano foi iniciado, não necessariamente na segunda
alter table public.atividades drop constraint atividades_semana_check;
alter table public.atividades
  add column plano_ordem int,
  add column subassunto_id text references public.subassuntos(id);
create unique index atividades_plano on public.atividades (estudante_id, plano_ordem);

alter table public.perfis add column plano_inicio date;
grant update (plano_inicio) on public.perfis to authenticated;

-- Concluir cartões atualiza o status do assunto no conteúdo programático
create function public.atividade_atualiza_progresso() returns trigger
language plpgsql set search_path = '' as $$
declare v_status text := 'estudando';
begin
  if new.assunto_id is null or new.status = 'a_fazer' then return new; end if;
  if new.status = 'concluido' and not exists (
       select 1 from public.atividades a
        where a.estudante_id = new.estudante_id and a.assunto_id = new.assunto_id
          and a.tipo = 'estudo' and a.status <> 'concluido') then
    v_status := 'concluido';
  end if;
  insert into public.progresso_assuntos as p (estudante_id, assunto_id, status)
  values (new.estudante_id, new.assunto_id, v_status)
  on conflict (estudante_id, assunto_id) do update
     set status = case when p.status = 'concluido' then p.status else excluded.status end,
         atualizado_em = now();
  return new;
end $$;

create trigger ao_mudar_atividade after update of status on public.atividades
  for each row execute function public.atividade_atualiza_progresso();

-- Gabarito: 'ia' = resolvido por inteligência artificial; 'revisado' = conferido por uma pessoa
alter table public.gabaritos drop constraint gabaritos_status_check;
alter table public.gabaritos drop constraint gabaritos_check;
alter table public.gabaritos
  add constraint gabaritos_status_check
    check (status in ('pendente_conferencia','oficial','anulada','divergente','ia','revisado')),
  add constraint gabaritos_letra_check
    check (status not in ('oficial','ia','revisado') or alternativa_correta is not null),
  add column explicacao text;

drop function public.responder_questao(text, text);
create function public.responder_questao(p_questao text, p_letra text)
returns table (situacao text, correta boolean, gabarito text, explicacao text)
language plpgsql security definer set search_path = '' as $$
declare v_status text; v_letra text; v_texto text; v_correta boolean; v_vale boolean;
begin
  if auth.uid() is null then raise exception 'Não autenticado'; end if;
  select g.status, g.alternativa_correta, g.explicacao into v_status, v_letra, v_texto
    from public.gabaritos g where g.questao_id = p_questao;
  v_vale := coalesce(v_status in ('oficial','ia','revisado'), false);
  if v_vale then v_correta := (p_letra = v_letra); end if;
  insert into public.respostas (estudante_id, questao_id, letra, correta)
  values (auth.uid(), p_questao, p_letra, v_correta);
  return query select
    coalesce(v_status, 'pendente_conferencia'),
    v_correta,
    case when v_vale then v_letra end,
    case when v_vale then v_texto end;
end $$;

drop function public.gabarito_dos_erros();
create function public.gabarito_dos_erros()
returns table (questao_id text, alternativa_correta text, situacao text, explicacao text)
language sql stable security definer set search_path = '' as $$
  select g.questao_id, g.alternativa_correta, g.status, g.explicacao
    from public.gabaritos g
    join public.caderno_erros c on c.questao_id = g.questao_id
   where c.estudante_id = auth.uid() and g.status in ('oficial','ia','revisado');
$$;

create or replace function public.recorrigir() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.respostas r
     set correta = case when new.status in ('oficial','ia','revisado') then r.letra = new.alternativa_correta end
   where r.questao_id = new.questao_id;
  return new;
end $$;

-- Responsável: vê e corrige o gabarito (não oficial) das questões que seus estudantes responderam
create function public.gabaritos_para_revisar()
returns table (questao_id text, alternativa_correta text, explicacao text, situacao text,
               baixa_confianca boolean, estudante text, marcada text)
language sql stable security definer set search_path = '' as $$
  select * from (
    select distinct on (g.questao_id)
           g.questao_id, g.alternativa_correta, g.explicacao, g.status,
           coalesce(g.observacao = 'confiança baixa', false), p.nome, r.letra
      from public.vinculos v
      join public.respostas r on r.estudante_id = v.estudante_id
      join public.gabaritos g on g.questao_id = r.questao_id
      join public.perfis p on p.id = v.estudante_id
     where v.responsavel_id = auth.uid() and g.status in ('ia','revisado')
     order by g.questao_id, r.respondida_em desc
  ) x;
$$;

create function public.corrigir_gabarito(p_questao text, p_letra text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_letra not in ('A','B','C','D','E') then raise exception 'Alternativa inválida'; end if;
  if not (public.eh_admin() or exists (
        select 1 from public.vinculos v
          join public.respostas r on r.estudante_id = v.estudante_id
         where v.responsavel_id = auth.uid() and r.questao_id = p_questao)) then
    raise exception 'Sem permissão para esta questão';
  end if;
  update public.gabaritos g
     set status = 'revisado',
         explicacao = case when g.alternativa_correta = p_letra then g.explicacao end,
         alternativa_correta = p_letra,
         alternativa_id = p_questao || '_' || lower(p_letra),
         observacao = null,
         fonte = 'Revisado por ' || (select nome from public.perfis where id = auth.uid())
   where g.questao_id = p_questao and g.status in ('ia','revisado');
  if not found then raise exception 'Este gabarito não pode ser alterado por aqui'; end if;
end $$;

revoke execute on function public.atividade_atualiza_progresso(), public.responder_questao(text, text),
  public.gabarito_dos_erros(), public.gabaritos_para_revisar(), public.corrigir_gabarito(text, text)
  from public, anon;
grant execute on function public.responder_questao(text, text), public.gabarito_dos_erros(),
  public.gabaritos_para_revisar(), public.corrigir_gabarito(text, text) to authenticated;

-- "Esta semana" nos indicadores segue a semana do plano
create or replace function public.indicadores(p_estudante uuid) returns jsonb
language sql stable set search_path = '' as $$
  with fuso as (select 'America/Recife'::text as tz),
  inicio_semana as (
    select coalesce(
             p.plano_inicio + ((now() at time zone tz)::date - p.plano_inicio) / 7 * 7,
             date_trunc('week', now() at time zone tz)::date) as d
      from fuso left join public.perfis p on p.id = p_estudante
  ),
  dias as (
    select (respondida_em at time zone tz)::date as d from public.respostas, fuso where estudante_id = p_estudante
    union
    select (inicio at time zone tz)::date from public.sessoes_estudo, fuso where estudante_id = p_estudante and segundos >= 60
    union
    select (concluido_em at time zone tz)::date from public.atividades, fuso
     where estudante_id = p_estudante and concluido_em is not null
  )
  select jsonb_build_object(
    'assuntos_total', (select count(*) from public.assuntos),
    'assuntos_concluidos', (select count(*) from public.progresso_assuntos where estudante_id = p_estudante and status = 'concluido'),
    'assuntos_estudando', (select count(*) from public.progresso_assuntos where estudante_id = p_estudante and status = 'estudando'),
    'respondidas', (select count(*) from public.respostas where estudante_id = p_estudante),
    'acertos', (select count(*) from public.respostas where estudante_id = p_estudante and correta),
    'erros', (select count(*) from public.respostas where estudante_id = p_estudante and not correta),
    'segundos', (select coalesce(sum(segundos), 0) from public.sessoes_estudo where estudante_id = p_estudante),
    'semana', jsonb_build_object(
      'segundos', (select coalesce(sum(segundos), 0) from public.sessoes_estudo, fuso, inicio_semana s
                    where estudante_id = p_estudante and (inicio at time zone tz)::date >= s.d),
      'respondidas', (select count(*) from public.respostas, fuso, inicio_semana s
                    where estudante_id = p_estudante and (respondida_em at time zone tz)::date >= s.d),
      'atividades', (select count(*) from public.atividades, inicio_semana s where estudante_id = p_estudante and semana = s.d),
      'concluidas', (select count(*) from public.atividades, inicio_semana s where estudante_id = p_estudante and semana = s.d and status = 'concluido')
    ),
    'disciplinas', (select coalesce(jsonb_agg(x order by x.disciplina), '[]'::jsonb) from (
        select d.nome as disciplina,
               count(*) filter (where r.correta) as acertos,
               count(*) filter (where not r.correta) as erros
          from public.respostas r
          join public.questoes q on q.id = r.questao_id
          join public.disciplinas d on d.id = q.disciplina_id
         where r.estudante_id = p_estudante
         group by d.nome) x),
    'dias', (select coalesce(jsonb_agg(d order by d), '[]'::jsonb) from dias)
  );
$$;

-- Simulados, revisões programadas, anotações e meta semanal

alter table public.perfis add column meta_horas smallint not null default 10 check (meta_horas between 1 and 60);
grant update (meta_horas) on public.perfis to authenticated;

-- Simulado entregue: guarda só o que foi marcado; a nota é calculada pelo gabarito atual
create table public.simulados (
  id bigint generated always as identity primary key,
  estudante_id uuid not null references public.perfis(id) on delete cascade,
  prova_id text not null references public.provas(id) on delete cascade,
  segundos int not null check (segundos between 0 and 43200),
  respostas jsonb not null,
  criado_em timestamptz not null default now()
);
create index on public.simulados (estudante_id, criado_em);

create table public.anotacoes (
  estudante_id uuid not null default auth.uid() references public.perfis(id) on delete cascade,
  assunto_id text not null references public.assuntos(id) on delete cascade,
  texto text not null check (char_length(texto) <= 10000),
  atualizado_em timestamptz not null default now(),
  primary key (estudante_id, assunto_id)
);

create table public.revisoes_feitas (
  estudante_id uuid not null default auth.uid() references public.perfis(id) on delete cascade,
  referencia text not null check (char_length(referencia) <= 120),
  intervalo smallint not null check (intervalo in (1, 7, 30)),
  feita_em timestamptz not null default now(),
  primary key (estudante_id, referencia, intervalo)
);

alter table public.simulados enable row level security;
alter table public.anotacoes enable row level security;
alter table public.revisoes_feitas enable row level security;
revoke all on public.simulados, public.anotacoes, public.revisoes_feitas from anon, authenticated;
grant all on public.simulados, public.anotacoes, public.revisoes_feitas to service_role;

grant select on public.simulados to authenticated;
create policy le on public.simulados for select to authenticated
  using (estudante_id = auth.uid() or public.acompanha(estudante_id));

-- anotações e revisões são privadas do estudante
grant select, insert, update, delete on public.anotacoes, public.revisoes_feitas to authenticated;
create policy dono on public.anotacoes for all to authenticated
  using (estudante_id = auth.uid()) with check (estudante_id = auth.uid());
create policy dono on public.revisoes_feitas for all to authenticated
  using (estudante_id = auth.uid()) with check (estudante_id = auth.uid());

-- Entrega o simulado: registra as respostas (que alimentam o caderno de erros) e o tempo de estudo
create function public.finalizar_simulado(p_prova text, p_respostas jsonb, p_segundos int) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_id bigint; v_validas jsonb; v_segundos int := least(greatest(coalesce(p_segundos, 0), 0), 43200);
begin
  if auth.uid() is null then raise exception 'Não autenticado'; end if;
  select jsonb_object_agg(q.id, p_respostas ->> q.id) into v_validas
    from public.questoes q
   where q.prova_id = p_prova and p_respostas ->> q.id in ('A','B','C','D','E');
  if v_validas is null then raise exception 'Nenhuma questão respondida'; end if;

  insert into public.respostas (estudante_id, questao_id, letra, correta)
  select auth.uid(), m.key, m.value,
         case when g.status in ('oficial','ia','revisado') then m.value = g.alternativa_correta end
    from jsonb_each_text(v_validas) m
    left join public.gabaritos g on g.questao_id = m.key;

  insert into public.simulados (estudante_id, prova_id, segundos, respostas)
  values (auth.uid(), p_prova, v_segundos, v_validas)
  returning id into v_id;

  if v_segundos >= 60 then
    insert into public.sessoes_estudo (estudante_id, inicio, segundos)
    values (auth.uid(), now() - make_interval(secs => v_segundos), v_segundos);
  end if;
  return v_id;
end $$;

-- Notas dos simulados (do próprio estudante ou de quem o responsável acompanha).
-- Questão em branco conta como erro; anulada ou sem gabarito fica fora do total.
create function public.notas_simulados(p_estudante uuid)
returns table (id bigint, prova_id text, edicao text, segundos int, criado_em timestamptz, acertos int, total int)
language sql stable security definer set search_path = '' as $$
  select s.id, s.prova_id, p.edicao, s.segundos, s.criado_em,
         (count(*) filter (where s.respostas ->> q.id = g.alternativa_correta))::int,
         (count(g.questao_id))::int
    from public.simulados s
    join public.provas p on p.id = s.prova_id
    join public.questoes q on q.prova_id = s.prova_id
    left join public.gabaritos g on g.questao_id = q.id and g.status in ('oficial','ia','revisado')
   where s.estudante_id = p_estudante
     and (p_estudante = auth.uid() or public.acompanha(p_estudante))
   group by s.id, p.edicao
   order by s.criado_em desc;
$$;

-- Correção questão a questão, só para quem fez o simulado
create function public.correcao_simulado(p_simulado bigint)
returns table (questao_id text, ordem int, disciplina text, marcada text, gabarito text, situacao text, explicacao text)
language sql stable security definer set search_path = '' as $$
  select q.id, q.ordem::int, d.nome, s.respostas ->> q.id,
         case when g.status in ('oficial','ia','revisado') then g.alternativa_correta end,
         coalesce(g.status, 'pendente_conferencia'),
         case when g.status in ('oficial','ia','revisado') then g.explicacao end
    from public.simulados s
    join public.questoes q on q.prova_id = s.prova_id
    join public.disciplinas d on d.id = q.disciplina_id
    left join public.gabaritos g on g.questao_id = q.id
   where s.id = p_simulado and s.estudante_id = auth.uid()
   order by q.ordem;
$$;

revoke execute on function public.finalizar_simulado(text, jsonb, int), public.notas_simulados(uuid),
  public.correcao_simulado(bigint) from public, anon;
grant execute on function public.finalizar_simulado(text, jsonb, int), public.notas_simulados(uuid),
  public.correcao_simulado(bigint) to authenticated;

-- Chamados: estudante ou responsável avisa um erro ou dá uma sugestão; o administrador responde

create table public.chamados (
  id bigint generated always as identity primary key,
  autor_id uuid not null default auth.uid() references public.perfis(id) on delete cascade,
  tipo text not null check (tipo in ('erro', 'sugestao')),
  titulo text not null check (char_length(titulo) between 3 and 120),
  descricao text not null check (char_length(descricao) between 1 and 4000),
  status text not null default 'aberto' check (status in ('aberto', 'em_andamento', 'resolvido')),
  resposta text check (char_length(resposta) <= 4000),
  criado_em timestamptz not null default now()
);

alter table public.chamados enable row level security;
revoke all on public.chamados from anon, authenticated;
grant all on public.chamados to service_role;

-- quem abre só preenche tipo, título e descrição; status e resposta são do administrador
grant select on public.chamados to authenticated;
grant insert (tipo, titulo, descricao) on public.chamados to authenticated;
grant update (status, resposta) on public.chamados to authenticated;

create policy le on public.chamados for select to authenticated
  using (autor_id = auth.uid() or public.eh_admin());
create policy abre on public.chamados for insert to authenticated
  with check (autor_id = auth.uid());
create policy responde on public.chamados for update to authenticated
  using (public.eh_admin()) with check (public.eh_admin());

commit;
