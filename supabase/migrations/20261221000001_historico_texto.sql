-- Resumo guardado quando as fotos saem do sistema: a sessão vira histórico só em texto.
alter table albums add column if not exists archived_at timestamptz, add column if not exists photos_chosen int;
