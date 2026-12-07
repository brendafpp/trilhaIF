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
