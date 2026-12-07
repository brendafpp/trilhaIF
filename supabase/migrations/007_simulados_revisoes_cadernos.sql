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
