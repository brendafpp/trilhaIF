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
