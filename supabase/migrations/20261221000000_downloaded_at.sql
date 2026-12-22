-- Quando o cliente baixou as fotos entregues; a limpeza apaga 7 dias depois (ou 30 dias após a entrega).
alter table albums add column if not exists downloaded_at timestamptz;
