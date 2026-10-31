-- 1) Numeração das fotos por sessão (Nº 1, 2, 3…), para a dona e o cliente falarem da mesma foto.
alter table photos add column number int;
update photos p set number = s.n
from (select id, row_number() over (partition by album_id order by created_at) as n from photos) s
where p.id = s.id;
alter table photos alter column number set not null;
create unique index photos_album_number_idx on photos (album_id, number);

create function set_photo_number() returns trigger
language plpgsql set search_path = public as $$
begin
  -- lock por álbum: os uploads correm em paralelo e não podem gerar o mesmo número
  perform pg_advisory_xact_lock(hashtext(new.album_id::text));
  select coalesce(max(number), 0) + 1 into new.number from photos where album_id = new.album_id;
  return new;
end $$;

create trigger photos_set_number before insert on photos
for each row execute function set_photo_number();

-- 2) Fotos do site (portfólio público), geridas pela dona no /admin/site.
create table site_photos (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null default auth.uid() references auth.users on delete cascade,
  section      text not null check (section in ('momentos', 'favoritos')),
  storage_path text not null,
  tag          text not null default '' check (length(tag) <= 40),
  title        text not null default '' check (length(title) <= 80),
  description  text not null default '' check (length(description) <= 240),
  watermark    text not null default 'none' check (watermark in ('none', 'discreta', 'mosaico')),
  sort         int  not null default 0,
  created_at   timestamptz not null default now()
);
create index site_photos_section_sort_idx on site_photos (section, sort);

alter table site_photos enable row level security;

create policy "site é público" on site_photos
  for select to anon, authenticated using (true);

create policy "dona gere o site" on site_photos
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Bucket público: as imagens do site já vão processadas (redimensionadas e, se escolhido, com marca d'água).
insert into storage.buckets (id, name, public) values ('site', 'site', true)
on conflict (id) do nothing;

-- Caminho: <owner_id>/<arquivo>
create policy "dona gere imagens do site" on storage.objects
  for all to authenticated
  using (bucket_id = 'site' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'site' and (storage.foldername(name))[1] = (select auth.uid())::text);
