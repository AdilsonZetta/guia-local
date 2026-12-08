-- Taxonomia do guia (20 categorias, 231 subcategorias).
-- Não remove nem altera businesses.category_id. Reverter: drop das três tabelas.
begin;

create table if not exists public.taxonomy_categories (
  slug text primary key,
  name text not null,
  sort integer not null,
  icon text not null,
  featured boolean not null default false,
  optional boolean not null default false
);

create table if not exists public.taxonomy_subcategories (
  category_slug text not null references public.taxonomy_categories (slug),
  slug text not null,
  name text not null,
  sort integer not null,
  primary key (category_slug, slug)
);

create table if not exists public.business_classifications (
  business_id uuid not null references public.businesses (id) on delete cascade,
  category_slug text not null,
  subcategory_slug text not null,
  is_primary boolean not null default false,
  evidence text not null,
  confidence text not null,
  primary key (business_id, category_slug, subcategory_slug),
  foreign key (category_slug, subcategory_slug)
    references public.taxonomy_subcategories (category_slug, slug)
);

create unique index if not exists business_classifications_one_primary
  on public.business_classifications (business_id)
  where is_primary;

alter table public.taxonomy_categories enable row level security;
alter table public.taxonomy_subcategories enable row level security;
alter table public.business_classifications enable row level security;

drop policy if exists taxonomy_categories_read on public.taxonomy_categories;
create policy taxonomy_categories_read on public.taxonomy_categories
  for select to anon, authenticated using (true);

drop policy if exists taxonomy_subcategories_read on public.taxonomy_subcategories;
create policy taxonomy_subcategories_read on public.taxonomy_subcategories
  for select to anon, authenticated using (true);

drop policy if exists business_classifications_read on public.business_classifications;
create policy business_classifications_read on public.business_classifications
  for select to anon, authenticated using (true);

drop policy if exists taxonomy_categories_admin on public.taxonomy_categories;
create policy taxonomy_categories_admin on public.taxonomy_categories
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists taxonomy_subcategories_admin on public.taxonomy_subcategories;
create policy taxonomy_subcategories_admin on public.taxonomy_subcategories
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists business_classifications_admin on public.business_classifications;
create policy business_classifications_admin on public.business_classifications
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

revoke all on table public.taxonomy_categories from public;
revoke all on table public.taxonomy_subcategories from public;
revoke all on table public.business_classifications from public;
grant select on table public.taxonomy_categories to anon, authenticated;
grant select on table public.taxonomy_subcategories to anon, authenticated;
grant select on table public.business_classifications to anon, authenticated;
grant insert, update, delete on table public.taxonomy_categories to authenticated;
grant insert, update, delete on table public.taxonomy_subcategories to authenticated;
grant insert, update, delete on table public.business_classifications to authenticated;

insert into public.taxonomy_categories (slug, name, sort, icon, featured, optional)
values
  ('comer-e-beber', 'Comer e beber', 1, 'utensils', true, false),
  ('mercados', 'Mercados', 2, 'basket', true, false),
  ('saude', 'Saúde', 3, 'heart-pulse', true, false),
  ('beleza-e-estetica', 'Beleza e estética', 4, 'scissors', true, false),
  ('lojas-e-compras', 'Lojas e compras', 5, 'bag', true, false),
  ('casa-e-construcao', 'Casa e construção', 6, 'hammer', false, false),
  ('servicos-e-reparos', 'Serviços e reparos', 7, 'wrench', true, false),
  ('carros-e-motos', 'Carros e motos', 8, 'car', true, false),
  ('tecnologia', 'Tecnologia', 9, 'laptop', false, false),
  ('educacao-e-cursos', 'Educação e cursos', 10, 'graduation-cap', false, false),
  ('esportes-e-atividades', 'Esportes e atividades', 11, 'dumbbell', false, false),
  ('pets', 'Pets', 12, 'paw-print', true, false),
  ('festas-e-eventos', 'Festas e eventos', 13, 'party-popper', false, false),
  ('lazer-e-turismo', 'Lazer e turismo', 14, 'palmtree', false, false),
  ('imoveis', 'Imóveis', 15, 'building', false, false),
  ('transporte-e-entregas', 'Transporte e entregas', 16, 'truck', false, false),
  ('servicos-profissionais', 'Serviços profissionais', 17, 'briefcase', false, false),
  ('financas-e-seguros', 'Finanças e seguros', 18, 'landmark', false, false),
  ('agro-e-campo', 'Agro e campo', 19, 'tractor', false, false),
  ('utilidade-publica', 'Utilidade pública', 20, 'shield', false, true)
on conflict (slug) do update
set name = excluded.name,
    sort = excluded.sort,
    icon = excluded.icon,
    featured = excluded.featured,
    optional = excluded.optional;

insert into public.taxonomy_subcategories (category_slug, slug, name, sort)
values
  ('comer-e-beber', 'restaurantes', 'Restaurantes', 1),
  ('comer-e-beber', 'pizzarias', 'Pizzarias', 2),
  ('comer-e-beber', 'hamburguerias', 'Hamburguerias', 3),
  ('comer-e-beber', 'lanchonetes', 'Lanchonetes', 4),
  ('comer-e-beber', 'marmitarias', 'Marmitarias', 5),
  ('comer-e-beber', 'cafeterias', 'Cafeterias', 6),
  ('comer-e-beber', 'confeitarias-e-docerias', 'Confeitarias e docerias', 7),
  ('comer-e-beber', 'sorveterias', 'Sorveterias', 8),
  ('comer-e-beber', 'acai', 'Açaí', 9),
  ('comer-e-beber', 'bares-e-pubs', 'Bares e pubs', 10),
  ('comer-e-beber', 'espetinhos', 'Espetinhos', 11),
  ('comer-e-beber', 'pastelarias', 'Pastelarias', 12),
  ('mercados', 'supermercados', 'Supermercados', 1),
  ('mercados', 'mercadinhos-e-mercearias', 'Mercadinhos e mercearias', 2),
  ('mercados', 'atacarejos', 'Atacarejos', 3),
  ('mercados', 'padarias', 'Padarias', 4),
  ('mercados', 'hortifrutis-e-sacoloes', 'Hortifrútis e sacolões', 5),
  ('mercados', 'acougues', 'Açougues', 6),
  ('mercados', 'peixarias', 'Peixarias', 7),
  ('mercados', 'emporios', 'Empórios', 8),
  ('mercados', 'produtos-naturais', 'Produtos naturais', 9),
  ('mercados', 'lojas-de-conveniencia', 'Lojas de conveniência', 10),
  ('mercados', 'distribuidoras-de-bebidas', 'Distribuidoras de bebidas', 11),
  ('mercados', 'distribuidoras-de-agua-e-gas', 'Distribuidoras de água e gás', 12),
  ('saude', 'clinicas-e-consultorios-medicos', 'Clínicas e consultórios médicos', 1),
  ('saude', 'dentistas', 'Dentistas', 2),
  ('saude', 'psicologos', 'Psicólogos', 3),
  ('saude', 'fisioterapeutas', 'Fisioterapeutas', 4),
  ('saude', 'nutricionistas', 'Nutricionistas', 5),
  ('saude', 'fonoaudiologos', 'Fonoaudiólogos', 6),
  ('saude', 'terapeutas-ocupacionais', 'Terapeutas ocupacionais', 7),
  ('saude', 'laboratorios', 'Laboratórios', 8),
  ('saude', 'clinicas-de-exames', 'Clínicas de exames', 9),
  ('saude', 'hospitais', 'Hospitais', 10),
  ('saude', 'farmacias', 'Farmácias', 11),
  ('saude', 'oticas', 'Óticas', 12),
  ('saude', 'atendimento-de-saude-domiciliar', 'Atendimento de saúde domiciliar', 13),
  ('beleza-e-estetica', 'saloes-de-beleza', 'Salões de beleza', 1),
  ('beleza-e-estetica', 'barbearias', 'Barbearias', 2),
  ('beleza-e-estetica', 'manicure-e-pedicure', 'Manicure e pedicure', 3),
  ('beleza-e-estetica', 'maquiagem', 'Maquiagem', 4),
  ('beleza-e-estetica', 'sobrancelhas-e-cilios', 'Sobrancelhas e cílios', 5),
  ('beleza-e-estetica', 'depilacao', 'Depilação', 6),
  ('beleza-e-estetica', 'estetica-facial', 'Estética facial', 7),
  ('beleza-e-estetica', 'estetica-corporal', 'Estética corporal', 8),
  ('beleza-e-estetica', 'massagens-e-spas', 'Massagens e spas', 9),
  ('beleza-e-estetica', 'tatuagem-e-piercing', 'Tatuagem e piercing', 10),
  ('lojas-e-compras', 'moda-feminina', 'Moda feminina', 1),
  ('lojas-e-compras', 'moda-masculina', 'Moda masculina', 2),
  ('lojas-e-compras', 'moda-infantil', 'Moda infantil', 3),
  ('lojas-e-compras', 'calcados', 'Calçados', 4),
  ('lojas-e-compras', 'bolsas-e-acessorios', 'Bolsas e acessórios', 5),
  ('lojas-e-compras', 'joias-e-relogios', 'Joias e relógios', 6),
  ('lojas-e-compras', 'cosmeticos-e-perfumaria', 'Cosméticos e perfumaria', 7),
  ('lojas-e-compras', 'moveis-e-decoracao', 'Móveis e decoração', 8),
  ('lojas-e-compras', 'eletrodomesticos', 'Eletrodomésticos', 9),
  ('lojas-e-compras', 'utilidades-domesticas', 'Utilidades domésticas', 10),
  ('lojas-e-compras', 'papelarias-e-livrarias', 'Papelarias e livrarias', 11),
  ('lojas-e-compras', 'brinquedos', 'Brinquedos', 12),
  ('lojas-e-compras', 'presentes-e-artesanato', 'Presentes e artesanato', 13),
  ('lojas-e-compras', 'brechos', 'Brechós', 14),
  ('casa-e-construcao', 'materiais-de-construcao', 'Materiais de construção', 1),
  ('casa-e-construcao', 'ferragens-e-ferramentas', 'Ferragens e ferramentas', 2),
  ('casa-e-construcao', 'tintas', 'Tintas', 3),
  ('casa-e-construcao', 'pisos-e-revestimentos', 'Pisos e revestimentos', 4),
  ('casa-e-construcao', 'iluminacao', 'Iluminação', 5),
  ('casa-e-construcao', 'madeireiras', 'Madeireiras', 6),
  ('casa-e-construcao', 'vidracarias', 'Vidraçarias', 7),
  ('casa-e-construcao', 'marmorarias', 'Marmorarias', 8),
  ('casa-e-construcao', 'marcenarias', 'Marcenarias', 9),
  ('casa-e-construcao', 'serralherias', 'Serralherias', 10),
  ('casa-e-construcao', 'arquitetos', 'Arquitetos', 11),
  ('casa-e-construcao', 'engenheiros', 'Engenheiros', 12),
  ('casa-e-construcao', 'construtoras', 'Construtoras', 13),
  ('casa-e-construcao', 'pedreiros', 'Pedreiros', 14),
  ('casa-e-construcao', 'pintores', 'Pintores', 15),
  ('casa-e-construcao', 'gesso-e-drywall', 'Gesso e drywall', 16),
  ('servicos-e-reparos', 'eletricistas', 'Eletricistas', 1),
  ('servicos-e-reparos', 'encanadores', 'Encanadores', 2),
  ('servicos-e-reparos', 'chaveiros', 'Chaveiros', 3),
  ('servicos-e-reparos', 'instalacao-e-manutencao-de-ar-condicionado', 'Instalação e manutenção de ar-condicionado', 4),
  ('servicos-e-reparos', 'conserto-de-eletrodomesticos', 'Conserto de eletrodomésticos', 5),
  ('servicos-e-reparos', 'montagem-de-moveis', 'Montagem de móveis', 6),
  ('servicos-e-reparos', 'limpeza-e-diaristas', 'Limpeza e diaristas', 7),
  ('servicos-e-reparos', 'lavanderias', 'Lavanderias', 8),
  ('servicos-e-reparos', 'costureiras-e-ajustes', 'Costureiras e ajustes', 9),
  ('servicos-e-reparos', 'conserto-de-calcados-e-bolsas', 'Conserto de calçados e bolsas', 10),
  ('servicos-e-reparos', 'jardinagem', 'Jardinagem', 11),
  ('servicos-e-reparos', 'manutencao-de-piscinas', 'Manutenção de piscinas', 12),
  ('servicos-e-reparos', 'dedetizacao', 'Dedetização', 13),
  ('carros-e-motos', 'concessionarias-e-revendas', 'Concessionárias e revendas', 1),
  ('carros-e-motos', 'oficinas-mecanicas', 'Oficinas mecânicas', 2),
  ('carros-e-motos', 'oficinas-de-motos', 'Oficinas de motos', 3),
  ('carros-e-motos', 'autoeletricas', 'Autoelétricas', 4),
  ('carros-e-motos', 'autopecas', 'Autopeças', 5),
  ('carros-e-motos', 'motopecas', 'Motopeças', 6),
  ('carros-e-motos', 'pneus-e-borracharias', 'Pneus e borracharias', 7),
  ('carros-e-motos', 'funilaria-e-pintura', 'Funilaria e pintura', 8),
  ('carros-e-motos', 'lava-jatos', 'Lava-jatos', 9),
  ('carros-e-motos', 'estetica-automotiva', 'Estética automotiva', 10),
  ('carros-e-motos', 'som-e-acessorios', 'Som e acessórios', 11),
  ('carros-e-motos', 'vidros-automotivos', 'Vidros automotivos', 12),
  ('carros-e-motos', 'postos-de-combustivel', 'Postos de combustível', 13),
  ('carros-e-motos', 'estacionamentos', 'Estacionamentos', 14),
  ('carros-e-motos', 'guinchos', 'Guinchos', 15),
  ('carros-e-motos', 'locadoras-de-veiculos', 'Locadoras de veículos', 16),
  ('carros-e-motos', 'despachantes-veiculares', 'Despachantes veiculares', 17),
  ('tecnologia', 'lojas-de-informatica', 'Lojas de informática', 1),
  ('tecnologia', 'lojas-de-celulares-e-acessorios', 'Lojas de celulares e acessórios', 2),
  ('tecnologia', 'lojas-de-eletronicos', 'Lojas de eletrônicos', 3),
  ('tecnologia', 'assistencia-de-celulares', 'Assistência de celulares', 4),
  ('tecnologia', 'assistencia-de-computadores', 'Assistência de computadores', 5),
  ('tecnologia', 'assistencia-de-eletronicos', 'Assistência de eletrônicos', 6),
  ('tecnologia', 'provedores-de-internet', 'Provedores de internet', 7),
  ('tecnologia', 'redes-e-suporte-de-informatica', 'Redes e suporte de informática', 8),
  ('tecnologia', 'cameras-e-alarmes', 'Câmeras e alarmes', 9),
  ('tecnologia', 'desenvolvimento-de-sites-e-sistemas', 'Desenvolvimento de sites e sistemas', 10),
  ('educacao-e-cursos', 'escolas', 'Escolas', 1),
  ('educacao-e-cursos', 'educacao-infantil', 'Educação infantil', 2),
  ('educacao-e-cursos', 'faculdades', 'Faculdades', 3),
  ('educacao-e-cursos', 'cursos-tecnicos', 'Cursos técnicos', 4),
  ('educacao-e-cursos', 'cursos-profissionalizantes', 'Cursos profissionalizantes', 5),
  ('educacao-e-cursos', 'idiomas', 'Idiomas', 6),
  ('educacao-e-cursos', 'reforco-escolar', 'Reforço escolar', 7),
  ('educacao-e-cursos', 'aulas-particulares', 'Aulas particulares', 8),
  ('educacao-e-cursos', 'preparatorios-para-concursos-e-vestibulares', 'Preparatórios para concursos e vestibulares', 9),
  ('educacao-e-cursos', 'musica', 'Música', 10),
  ('educacao-e-cursos', 'artes', 'Artes', 11),
  ('educacao-e-cursos', 'autoescolas', 'Autoescolas', 12),
  ('esportes-e-atividades', 'academias', 'Academias', 1),
  ('esportes-e-atividades', 'personal-trainers', 'Personal trainers', 2),
  ('esportes-e-atividades', 'pilates', 'Pilates', 3),
  ('esportes-e-atividades', 'ioga', 'Ioga', 4),
  ('esportes-e-atividades', 'danca', 'Dança', 5),
  ('esportes-e-atividades', 'artes-marciais', 'Artes marciais', 6),
  ('esportes-e-atividades', 'natacao', 'Natação', 7),
  ('esportes-e-atividades', 'escolas-de-futebol', 'Escolas de futebol', 8),
  ('esportes-e-atividades', 'beach-tennis', 'Beach tennis', 9),
  ('esportes-e-atividades', 'quadras-e-campos', 'Quadras e campos', 10),
  ('esportes-e-atividades', 'clubes-esportivos', 'Clubes esportivos', 11),
  ('esportes-e-atividades', 'lojas-de-artigos-esportivos', 'Lojas de artigos esportivos', 12),
  ('pets', 'pet-shops', 'Pet shops', 1),
  ('pets', 'clinicas-veterinarias', 'Clínicas veterinárias', 2),
  ('pets', 'hospitais-veterinarios', 'Hospitais veterinários', 3),
  ('pets', 'banho-e-tosa', 'Banho e tosa', 4),
  ('pets', 'lojas-de-racoes-e-acessorios', 'Lojas de rações e acessórios', 5),
  ('pets', 'adestramento', 'Adestramento', 6),
  ('pets', 'hoteis-para-pets', 'Hotéis para pets', 7),
  ('pets', 'creches-para-pets', 'Creches para pets', 8),
  ('pets', 'cuidadores-e-passeadores', 'Cuidadores e passeadores', 9),
  ('pets', 'transporte-de-animais', 'Transporte de animais', 10),
  ('festas-e-eventos', 'saloes-e-espacos-para-festas', 'Salões e espaços para festas', 1),
  ('festas-e-eventos', 'buffets', 'Buffets', 2),
  ('festas-e-eventos', 'decoracao', 'Decoração', 3),
  ('festas-e-eventos', 'cerimonialistas', 'Cerimonialistas', 4),
  ('festas-e-eventos', 'fotografia-e-filmagem', 'Fotografia e filmagem', 5),
  ('festas-e-eventos', 'djs-e-musicos', 'DJs e músicos', 6),
  ('festas-e-eventos', 'som-e-iluminacao', 'Som e iluminação', 7),
  ('festas-e-eventos', 'locacao-de-mesas-e-cadeiras', 'Locação de mesas e cadeiras', 8),
  ('festas-e-eventos', 'locacao-de-brinquedos', 'Locação de brinquedos', 9),
  ('festas-e-eventos', 'recreacao-infantil', 'Recreação infantil', 10),
  ('festas-e-eventos', 'bolos-e-doces-para-festas', 'Bolos e doces para festas', 11),
  ('festas-e-eventos', 'salgados-para-festas', 'Salgados para festas', 12),
  ('festas-e-eventos', 'lojas-de-artigos-para-festas', 'Lojas de artigos para festas', 13),
  ('lazer-e-turismo', 'parques-e-atracoes', 'Parques e atrações', 1),
  ('lazer-e-turismo', 'espacos-de-diversao-infantil', 'Espaços de diversão infantil', 2),
  ('lazer-e-turismo', 'cinemas', 'Cinemas', 3),
  ('lazer-e-turismo', 'teatros-e-centros-culturais', 'Teatros e centros culturais', 4),
  ('lazer-e-turismo', 'casas-de-shows', 'Casas de shows', 5),
  ('lazer-e-turismo', 'hoteis', 'Hotéis', 6),
  ('lazer-e-turismo', 'pousadas', 'Pousadas', 7),
  ('lazer-e-turismo', 'hospedagem-por-temporada', 'Hospedagem por temporada', 8),
  ('lazer-e-turismo', 'agencias-de-viagens', 'Agências de viagens', 9),
  ('lazer-e-turismo', 'guias-e-passeios-turisticos', 'Guias e passeios turísticos', 10),
  ('lazer-e-turismo', 'pesqueiros', 'Pesqueiros', 11),
  ('lazer-e-turismo', 'campings', 'Campings', 12),
  ('imoveis', 'imobiliarias', 'Imobiliárias', 1),
  ('imoveis', 'corretores-de-imoveis', 'Corretores de imóveis', 2),
  ('imoveis', 'administradoras-de-imoveis', 'Administradoras de imóveis', 3),
  ('imoveis', 'administradoras-de-condominios', 'Administradoras de condomínios', 4),
  ('imoveis', 'loteadoras', 'Loteadoras', 5),
  ('imoveis', 'coworkings-e-escritorios-compartilhados', 'Coworkings e escritórios compartilhados', 6),
  ('imoveis', 'self-storage-e-guarda-moveis', 'Self storage e guarda-móveis', 7),
  ('transporte-e-entregas', 'taxis', 'Táxis', 1),
  ('transporte-e-entregas', 'motoristas-particulares', 'Motoristas particulares', 2),
  ('transporte-e-entregas', 'transporte-executivo', 'Transporte executivo', 3),
  ('transporte-e-entregas', 'transporte-escolar', 'Transporte escolar', 4),
  ('transporte-e-entregas', 'transporte-por-vans', 'Transporte por vans', 5),
  ('transporte-e-entregas', 'mototaxis', 'Mototáxis', 6),
  ('transporte-e-entregas', 'motoboys', 'Motoboys', 7),
  ('transporte-e-entregas', 'entregas-locais', 'Entregas locais', 8),
  ('transporte-e-entregas', 'fretes', 'Fretes', 9),
  ('transporte-e-entregas', 'mudancas', 'Mudanças', 10),
  ('transporte-e-entregas', 'transportadoras', 'Transportadoras', 11),
  ('servicos-profissionais', 'advocacia', 'Advocacia', 1),
  ('servicos-profissionais', 'contabilidade', 'Contabilidade', 2),
  ('servicos-profissionais', 'consultoria-empresarial', 'Consultoria empresarial', 3),
  ('servicos-profissionais', 'marketing-e-publicidade', 'Marketing e publicidade', 4),
  ('servicos-profissionais', 'design', 'Design', 5),
  ('servicos-profissionais', 'graficas-e-comunicacao-visual', 'Gráficas e comunicação visual', 6),
  ('servicos-profissionais', 'traducao', 'Tradução', 7),
  ('servicos-profissionais', 'recursos-humanos-e-recrutamento', 'Recursos humanos e recrutamento', 8),
  ('servicos-profissionais', 'seguranca-privada', 'Segurança privada', 9),
  ('servicos-profissionais', 'consultoria-em-seguranca-do-trabalho', 'Consultoria em segurança do trabalho', 10),
  ('financas-e-seguros', 'bancos', 'Bancos', 1),
  ('financas-e-seguros', 'cooperativas-de-credito', 'Cooperativas de crédito', 2),
  ('financas-e-seguros', 'correspondentes-bancarios', 'Correspondentes bancários', 3),
  ('financas-e-seguros', 'corretoras-de-seguros', 'Corretoras de seguros', 4),
  ('financas-e-seguros', 'corretoras-de-investimentos', 'Corretoras de investimentos', 5),
  ('financas-e-seguros', 'consorcios', 'Consórcios', 6),
  ('financas-e-seguros', 'credito-e-financiamento', 'Crédito e financiamento', 7),
  ('financas-e-seguros', 'casas-de-cambio', 'Casas de câmbio', 8),
  ('agro-e-campo', 'lojas-agropecuarias', 'Lojas agropecuárias', 1),
  ('agro-e-campo', 'racoes-e-nutricao-animal', 'Rações e nutrição animal', 2),
  ('agro-e-campo', 'sementes-e-mudas', 'Sementes e mudas', 3),
  ('agro-e-campo', 'insumos-agricolas', 'Insumos agrícolas', 4),
  ('agro-e-campo', 'maquinas-e-implementos', 'Máquinas e implementos', 5),
  ('agro-e-campo', 'pecas-e-manutencao-de-maquinas-agricolas', 'Peças e manutenção de máquinas agrícolas', 6),
  ('agro-e-campo', 'irrigacao', 'Irrigação', 7),
  ('agro-e-campo', 'agronomos', 'Agrônomos', 8),
  ('agro-e-campo', 'veterinarios-de-animais-de-producao', 'Veterinários de animais de produção', 9),
  ('agro-e-campo', 'servicos-rurais', 'Serviços rurais', 10),
  ('agro-e-campo', 'selarias', 'Selarias', 11),
  ('utilidade-publica', 'orgaos-municipais', 'Órgãos municipais', 1),
  ('utilidade-publica', 'atendimento-ao-cidadao', 'Atendimento ao cidadão', 2),
  ('utilidade-publica', 'unidades-publicas-de-saude', 'Unidades públicas de saúde', 3),
  ('utilidade-publica', 'assistencia-social', 'Assistência social', 4),
  ('utilidade-publica', 'cartorios', 'Cartórios', 5),
  ('utilidade-publica', 'correios', 'Correios', 6),
  ('utilidade-publica', 'orgaos-de-transito', 'Órgãos de trânsito', 7),
  ('utilidade-publica', 'bibliotecas-publicas', 'Bibliotecas públicas', 8)
on conflict (category_slug, slug) do update
set name = excluded.name,
    sort = excluded.sort;

commit;
