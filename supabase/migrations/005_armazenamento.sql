-- Bucket privado com imagens e PDFs das provas
insert into storage.buckets (id, name, public) values ('banco', 'banco', false)
on conflict (id) do nothing;

create policy banco_leitura on storage.objects for select to authenticated using (bucket_id = 'banco');
create policy banco_admin on storage.objects for all to authenticated
  using (bucket_id = 'banco' and public.eh_admin()) with check (bucket_id = 'banco' and public.eh_admin());
