-- Nova seção do site: carrossel 3D "Ensaios em destaque".
alter table site_photos drop constraint site_photos_section_check;
alter table site_photos add constraint site_photos_section_check check (section in ('momentos', 'favoritos', 'filme', 'destaques'));
