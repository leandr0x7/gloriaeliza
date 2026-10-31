-- Nova seção do site: rolo de filme animado.
alter table site_photos drop constraint site_photos_section_check;
alter table site_photos add constraint site_photos_section_check check (section in ('momentos', 'favoritos', 'filme'));
