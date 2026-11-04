-- Pacotes e preços editáveis no /admin/site. Usa site_photos: title = nome, tag = preço, description = texto.
alter table site_photos drop constraint site_photos_section_check;
alter table site_photos add constraint site_photos_section_check
  check (section in ('momentos', 'favoritos', 'destaques', 'filme', 'album', 'historia', 'servicos'));

-- Os pacotes que estavam fixos no código viram registros, para já aparecerem no painel.
insert into site_photos (owner_id, section, storage_path, title, tag, description, sort)
select (select user_id from site_admins limit 1), 'servicos', v.path, v.name, v.price, v.body, v.ord
from (values
  ('/fotos/ensaio-jardim-2.jpg', 'Ensaio individual', 'R$ 300', 'Até 1 hora de ensaio externo, 20 fotos editadas, direção durante todo o ensaio e entrega digital em alta qualidade.', 0),
  ('/fotos/casal-abraco.jpg', 'Ensaio de casal', 'R$ 400', 'Até 1h30 de ensaio externo, 30 fotos editadas, direção e registros espontâneos dos dois.', 1),
  ('/fotos/pre-wedding-praia.jpg', 'Pré-wedding', 'R$ 550', 'Até 2 horas de ensaio e 50 fotos editadas para contar a história antes do grande dia.', 2),
  ('/fotos/quinze-anos.jpg', 'Aniversário', 'R$ 600', 'Até 2 horas de cobertura com fotos espontâneas e posadas dos principais momentos da festa.', 3),
  ('/fotos/casamento-civil-1.jpg', 'Casamento civil', 'R$ 650', 'Até 2 horas de cobertura da cerimônia, dos noivos e das fotos com familiares e amigos.', 4),
  ('/fotos/evento-pregacao.jpg', 'Eventos', 'a partir de R$ 700', 'Cobertura personalizada, com momentos espontâneos e fotos posadas quando necessário.', 5)
) as v(path, name, price, body, ord)
where not exists (select 1 from site_photos where section = 'servicos');
