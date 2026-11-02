-- 1) Quem administra: só quem está nesta tabela mexe em sessões, fotos e site.
--    Criar conta no Auth não dá acesso a nada.
create table site_admins (
  user_id    uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
alter table site_admins enable row level security;
create policy "admin vê o próprio registro" on site_admins
  for select to authenticated using (user_id = (select auth.uid()));

create function is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.site_admins where user_id = auth.uid())
$$;
revoke execute on function is_admin() from public, anon;
grant execute on function is_admin() to authenticated;

insert into site_admins (user_id) select id from auth.users;

-- 2) Troca as regras "cada um no que é seu" por "só administradores".
drop policy "dona gere os seus álbuns" on albums;
drop policy "dona gere as fotos dos seus álbuns" on photos;
drop policy "dona gere o site" on site_photos;
drop policy "dona gere ficheiros dos seus álbuns" on storage.objects;
drop policy "dona gere imagens do site" on storage.objects;

create policy "admin gere sessões" on albums
  for all to authenticated using ((select is_admin())) with check ((select is_admin()));
create policy "admin gere fotos das sessões" on photos
  for all to authenticated using ((select is_admin())) with check ((select is_admin()));
create policy "admin gere o site" on site_photos
  for all to authenticated using ((select is_admin())) with check ((select is_admin()));
create policy "admin gere arquivos" on storage.objects
  for all to authenticated
  using (bucket_id in ('originals', 'previews', 'site') and (select is_admin()))
  with check (bucket_id in ('originals', 'previews', 'site') and (select is_admin()));

-- 3) Entrega: o cliente só baixa depois que a fotógrafa libera (fotos já tratadas).
alter table albums add column delivered_at timestamptz;

-- 4) Página de álbum e dimensões das fotos (evita a página pular enquanto as imagens carregam).
alter table site_photos drop constraint site_photos_section_check;
alter table site_photos add constraint site_photos_section_check
  check (section in ('momentos', 'favoritos', 'destaques', 'filme', 'album'));
alter table site_photos add column width int, add column height int;
