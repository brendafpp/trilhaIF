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
