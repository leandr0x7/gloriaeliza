-- Galeria de seleção de fotos: álbuns, fotos, storage e RLS.
--
-- Modelo de acesso:
--   * Fotógrafa (authenticated): vê e edita só os SEUS álbuns/fotos/ficheiros (RLS por owner_id).
--   * Cliente (anon): ZERO acesso direto às tabelas e buckets. A galeria /galeria/[slug] é
--     servida pelo servidor Next (service role) que filtra SEMPRE por url_slug. O slug
--     (96 bits aleatórios) é a credencial do cliente — sem slug, não há fotos.

create type album_status as enum ('aguardando_selecao', 'aguardando_pagamento', 'selecionado', 'pago');

create table albums (
  id                uuid primary key default gen_random_uuid(),
  owner_id          uuid not null default auth.uid() references auth.users on delete cascade,
  client_name       text not null check (length(client_name) between 1 and 120),
  url_slug          text not null unique default encode(extensions.gen_random_bytes(12), 'hex'),
  included_photos   int  not null default 20  check (included_photos >= 0),
  extra_price_cents int  not null default 500 check (extra_price_cents >= 0), -- dinheiro em cêntimos, nunca float
  status            album_status not null default 'aguardando_selecao',
  amount_paid_cents int,
  created_at        timestamptz not null default now()
);

create table photos (
  id           uuid primary key default gen_random_uuid(),
  album_id     uuid not null references albums on delete cascade,
  storage_path text not null, -- original em alta, bucket "originals" (privado)
  preview_path text not null, -- reduzida + marca de água, bucket "previews" (privado)
  file_name    text not null, -- nome original (ex.: IMG_1234.jpg) para a fotógrafa encontrar no Lightroom
  width        int  not null,
  height       int  not null,
  blur_data    text,          -- data URL ~16px para o efeito blur-up
  is_selected  boolean not null default false,
  created_at   timestamptz not null default now()
);
create index photos_album_id_idx on photos (album_id);
create index albums_owner_id_idx on albums (owner_id);

-- ---------------------------------------------------------------- RLS
alter table albums enable row level security;
alter table photos enable row level security;

create policy "dona gere os seus álbuns" on albums
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "dona gere as fotos dos seus álbuns" on photos
  for all to authenticated
  using (exists (select 1 from albums a where a.id = album_id and a.owner_id = (select auth.uid())))
  with check (exists (select 1 from albums a where a.id = album_id and a.owner_id = (select auth.uid())));

-- Nenhuma policy para "anon": o cliente não lê nada diretamente.

-- ---------------------------------------------------------------- Storage
insert into storage.buckets (id, name, public)
values ('originals', 'originals', false), ('previews', 'previews', false)
on conflict (id) do nothing;

-- Caminho dos ficheiros: <album_id>/<photo_id>.<ext>; a 1.ª pasta tem de ser um álbum da dona.
create policy "dona gere ficheiros dos seus álbuns" on storage.objects
  for all to authenticated
  using (
    bucket_id in ('originals', 'previews')
    and (storage.foldername(name))[1] in (select id::text from albums where owner_id = (select auth.uid()))
  )
  with check (
    bucket_id in ('originals', 'previews')
    and (storage.foldername(name))[1] in (select id::text from albums where owner_id = (select auth.uid()))
  );
