-- Foto tratada que o cliente recebe. O original (storage_path) fica intacto, para reeditar ou mandar ao editor.
alter table photos add column edited_path text;

-- O que já foi tratado (o arquivo editado substituía o original) ou entregue continua disponível para o cliente.
update photos p set edited_path = p.storage_path
from albums a
where a.id = p.album_id and p.is_selected
  and (p.storage_path like '%-editada-%' or a.delivered_at is not null);
