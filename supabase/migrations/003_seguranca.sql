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
