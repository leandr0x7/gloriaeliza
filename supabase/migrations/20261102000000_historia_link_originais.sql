-- Seção "Histórias que merecem ser lembradas" (uma foto + a frase) gerenciável no painel.
alter table site_photos drop constraint site_photos_section_check;
alter table site_photos add constraint site_photos_section_check
  check (section in ('momentos', 'favoritos', 'destaques', 'filme', 'album', 'historia'));

-- Link privado com as fotos escolhidas, sem marca d'água. Nulo = desativado.
alter table albums add column originals_token text unique;
