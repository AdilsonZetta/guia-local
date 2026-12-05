-- Agenda pública de eventos e categoria nas notícias.
-- Não altera a função nf2-sefin.

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  summary text not null,
  description text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  show_time boolean not null default true,
  venue_name text not null,
  address text,
  maps_query text not null,
  price_label text,
  is_free boolean not null default false,
  category text not null,
  tags text[] not null default '{}',
  source_name text not null,
  source_url text not null,
  status text not null default 'published',
  created_at timestamptz not null default now(),
  constraint events_slug_key unique (slug),
  constraint events_slug_shape check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint events_status check (status in ('draft', 'published')),
  constraint events_source_url check (source_url ~ '^https://'),
  constraint events_window check (ends_at >= starts_at),
  constraint events_title_len check (char_length(title) between 8 and 160),
  constraint events_summary_len check (char_length(summary) between 20 and 280)
);

create index events_upcoming_idx
  on public.events (starts_at)
  where status = 'published';

alter table public.events enable row level security;

create policy events_public_read on public.events
  for select
  to anon, authenticated
  using (status = 'published');

create policy events_admin_write on public.events
  for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

revoke all on table public.events from public;
grant select on table public.events to anon, authenticated;
grant insert, update, delete on table public.events to authenticated;

alter table public.news_articles
  add column category text not null default 'Cidade';

alter table public.news_articles
  add constraint news_articles_category_len check (char_length(category) between 3 and 32);

create or replace view public.news_feed
with (security_invoker = true) as
select
  id,
  title,
  slug,
  summary,
  body,
  reading_minutes,
  published_at,
  created_at,
  (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'title', item.value ->> 'title',
          'outlet', coalesce(item.value ->> 'outlet', 'Veículo'),
          'url', item.value ->> 'url',
          'published_at', item.value ->> 'published_at'
        )
        order by item.ordinality
      ),
      '[]'::jsonb
    )
    from jsonb_array_elements(sources) with ordinality as item(value, ordinality)
  ) as sources,
  category
from public.news_articles
where status = 'published';

grant select on public.news_feed to anon, authenticated;

insert into public.events (
  slug, title, summary, description, starts_at, ends_at, show_time,
  venue_name, address, maps_query, price_label, is_free, category, tags,
  source_name, source_url
) values
(
  'fli-uberaba-2026',
  'Festival Literário de Uberaba',
  'A primeira edição segue neste sábado com mesas, oficinas e atividades infantis. A entrada é gratuita.',
  $d$A programação de sábado do FLi Uberaba se concentra na Praça Frei Eugênio, a partir das 9h30, com maculelê, homenagem a escritores da cidade e mesas no Centro Cultural Sesiminas.$d$ || E'\n\n' ||
  $d$Há oficinas, programação infantil e, às 19h30, roda de choro. Na sexta a abertura foi na Fundação Cultural, na Praça Rui Barbosa, 356.$d$,
  '2026-12-05 09:30:00-03',
  '2026-12-05 23:59:00-03',
  true,
  'Praça Frei Eugênio',
  'Praça Frei Eugênio, Centro, Uberaba',
  'Praça Frei Eugênio, Centro, Uberaba, MG',
  'Grátis',
  true,
  'Cultura',
  array['familia'],
  'G1 Triângulo',
  'https://g1.globo.com/mg/triangulo-mineiro/noticia/2026/12/04/comeca-o-1o-festival-literario-de-uberaba-veja-a-programacao-completa.ghtml'
),
(
  'enzo-danniel-abadiana',
  'Show acústico de Enzo e Danniel',
  'A casa abre às 19h na Cervejaria Abadiana. O show anunciado vai das 20h30 às 23h.',
  $d$A Abadiana apresenta a segunda edição do encontro acústico com a dupla Enzo e Danniel, no bairro Olinda.$d$ || E'\n\n' ||
  $d$O anúncio no Sympla não informa o valor do ingresso. Confira o preço na página oficial antes de sair de casa.$d$,
  '2026-12-05 19:00:00-03',
  '2026-12-05 23:59:00-03',
  true,
  'Cervejaria Abadiana',
  'Avenida Dona Maria de Santana Borges, 380, Olinda, Uberaba',
  'Cervejaria Abadiana, Avenida Dona Maria de Santana Borges 380, Olinda, Uberaba, MG',
  null,
  false,
  'Show',
  array['show'],
  'Sympla',
  'https://www.sympla.com.br/evento/caaaaaanta-mirosmaaar-2-enzo-danniel/3649083'
),
(
  'feira-abadia-servicos',
  'Serviços gratuitos na Feira da Abadia',
  'Vacina, corte de cabelo e testes de saúde a partir das 8h deste domingo, com apresentação de dança.',
  $d$O Todos por Uberaba na Feira leva corte de cabelo, aferição de pressão e teste de glicemia, sem custo. O Vacimóvel aplica vacinas da rotina, inclusive a dose contra a Covid-19.$d$ || E'\n\n' ||
  $d$Também há apresentação do Grupo de Dança CQC e sorteio de brindes dos feirantes. A ação reúne as secretarias de Governo, Agronegócio e Saúde, a Associação dos Feirantes e a Fundação Cultural.$d$,
  '2026-12-06 08:00:00-03',
  '2026-12-06 23:59:00-03',
  true,
  'Feira da Abadia',
  null,
  'Feira da Abadia, Uberaba, MG',
  'Grátis',
  true,
  'Cidade',
  array['familia'],
  'Jornal da Manhã',
  'https://jmonline.com.br/cidade/feira-da-abadia-tera-vacina-corte-de-cabelo-e-testes-de-saude-de-graca-neste-domingo-1.691178'
),
(
  'ecau-coral-piano-teatro',
  'Ecau: coral, piano e teatro',
  'Primeira noite do encerramento da Escola de Cultura e Arte, gratuita, a partir das 19h30.',
  $d$Alunos de canto coral, piano e teatro abrem a série "Do ensaio ao aplauso!" no Teatro Experimental de Uberaba.$d$ || E'\n\n' ||
  $d$O endereço anunciado é a Rua Padre Zeferino, 988, no bairro Fabrício. A entrada é livre.$d$,
  '2026-12-07 19:30:00-03',
  '2026-12-07 23:59:00-03',
  true,
  'Teatro Experimental de Uberaba',
  'Rua Padre Zeferino, 988, Fabrício, Uberaba',
  'Teatro Experimental de Uberaba, Rua Padre Zeferino 988, Fabrício, Uberaba, MG',
  'Grátis',
  true,
  'Cultura',
  array['familia'],
  'Jornal da Manhã',
  'https://jmonline.com.br/cidade/escola-de-cultura-e-arte-de-uberaba-encerra-ano-letivo-com-cinco-dias-de-apresentac-es-gratuitas-1.690744'
),
(
  'ecau-teclado-violino',
  'Ecau: teclado, violino e oficina',
  'Noite de teclado e violino, com oficina de impressão no mesmo horário. Entrada gratuita.',
  $d$Os alunos de teclado e violino se apresentam a partir das 19h30. No mesmo horário, a professora Elizabeth Finholdt ministra a oficina de impressão, também aberta ao público.$d$,
  '2026-12-08 19:30:00-03',
  '2026-12-08 23:59:00-03',
  true,
  'Teatro Experimental de Uberaba',
  'Rua Padre Zeferino, 988, Fabrício, Uberaba',
  'Teatro Experimental de Uberaba, Rua Padre Zeferino 988, Fabrício, Uberaba, MG',
  'Grátis',
  true,
  'Cultura',
  array['familia'],
  'Jornal da Manhã',
  'https://jmonline.com.br/cidade/escola-de-cultura-e-arte-de-uberaba-encerra-ano-letivo-com-cinco-dias-de-apresentac-es-gratuitas-1.690744'
),
(
  'ecau-orquestra-popular',
  'Ecau: orquestra, sopros e cordas',
  'Acordeon, cavaco, coral, orquestra de alunos, metais e saxofone, a partir das 19h30.',
  $d$A terceira noite reúne os cursos de acordeon, cavaco, coral, Orquestra Popular de Alunos, metais e saxofone.$d$ || E'\n\n' ||
  $d$Tudo acontece no Teatro Experimental, com entrada gratuita.$d$,
  '2026-12-09 19:30:00-03',
  '2026-12-09 23:59:00-03',
  true,
  'Teatro Experimental de Uberaba',
  'Rua Padre Zeferino, 988, Fabrício, Uberaba',
  'Teatro Experimental de Uberaba, Rua Padre Zeferino 988, Fabrício, Uberaba, MG',
  'Grátis',
  true,
  'Cultura',
  array['familia'],
  'Jornal da Manhã',
  'https://jmonline.com.br/cidade/escola-de-cultura-e-arte-de-uberaba-encerra-ano-letivo-com-cinco-dias-de-apresentac-es-gratuitas-1.690744'
),
(
  'ecau-violao',
  'Ecau: violão e oficina de impressão',
  'Alunos de violão apresentam o repertório do ano. A oficina de impressão se repete às 19h30.',
  $d$O curso de violão ocupa o palco a partir das 19h30. A oficina de impressão, com Elizabeth Finholdt, também volta nesse horário.$d$ || E'\n\n' ||
  $d$As duas atividades são gratuitas e abertas ao público, no Teatro Experimental.$d$,
  '2026-12-10 19:30:00-03',
  '2026-12-10 23:59:00-03',
  true,
  'Teatro Experimental de Uberaba',
  'Rua Padre Zeferino, 988, Fabrício, Uberaba',
  'Teatro Experimental de Uberaba, Rua Padre Zeferino 988, Fabrício, Uberaba, MG',
  'Grátis',
  true,
  'Cultura',
  array['familia'],
  'Jornal da Manhã',
  'https://jmonline.com.br/cidade/escola-de-cultura-e-arte-de-uberaba-encerra-ano-letivo-com-cinco-dias-de-apresentac-es-gratuitas-1.690744'
),
(
  'natal-praca-zumbi',
  'Natal na Praça Zumbi dos Palmares',
  'Noite gratuita com apresentações de escolas municipais e comércio em horário estendido.',
  $d$O calendário do Natal Uberaba 2026, tema Construindo Sonhos, marca 12 de dezembro na Praça Zumbi dos Palmares.$d$ || E'\n\n' ||
  $d$A prefeitura anunciou apresentações de escolas municipais. O horário de início dessa noite não foi publicado no calendário consultado.$d$,
  '2026-12-12 12:00:00-03',
  '2026-12-12 23:59:00-03',
  false,
  'Praça Zumbi dos Palmares',
  'Praça Zumbi dos Palmares, Uberaba',
  'Praça Zumbi dos Palmares, Uberaba, MG',
  'Grátis',
  true,
  'Natal',
  array['natal', 'familia'],
  'Jornal da Manhã',
  'https://jmonline.com.br/cidade/natal-em-uberaba-tera-seis-noites-de-atrac-es-gratuitas-veja-as-datas-e-a-programac-o-1.678515'
),
(
  'luzes-parque-fernando-costa',
  'Acendimento das luzes no Parque Fernando Costa',
  'Mais de um milhão de luzes, a partir das 19h, com a Caravana da Coca-Cola e o Papai Noel.',
  $d$A abertura é gratuita. Além da iluminação, o parque recebe a passagem da Caravana da Coca-Cola.$d$ || E'\n\n' ||
  $d$A reportagem também descreve feira de artesanato, culinária típica e seis food trucks. Os shows de artistas locais começam no dia 18, em eventos separados.$d$,
  '2026-12-14 19:00:00-03',
  '2026-12-14 23:59:00-03',
  true,
  'Parque Fernando Costa',
  'Parque Fernando Costa, Uberaba',
  'Parque Fernando Costa, Uberaba, MG',
  'Grátis',
  true,
  'Natal',
  array['natal', 'familia'],
  'G1 Triângulo',
  'https://g1.globo.com/mg/triangulo-mineiro/noticia/2026/12/03/mais-de-1-milhao-de-luzes-de-natal-serao-acesas-no-parque-fernando-costa.ghtml'
),
(
  'natal-concha-acustica',
  'Natal na Concha Acústica',
  'Noite gratuita com o coral da Igreja Quadrangular e outras atrações culturais.',
  $d$O calendário municipal reserva 17 de dezembro para a Praça Concha Acústica, dentro das seis noites do Natal Uberaba 2026.$d$ || E'\n\n' ||
  $d$A atração já anunciada é o coral da Igreja Quadrangular. O horário de início não veio publicado nesse calendário.$d$,
  '2026-12-17 12:00:00-03',
  '2026-12-17 23:59:00-03',
  false,
  'Praça Concha Acústica',
  'Praça Concha Acústica, Uberaba',
  'Concha Acústica, Uberaba, MG',
  'Grátis',
  true,
  'Natal',
  array['natal', 'familia'],
  'Jornal da Manhã',
  'https://jmonline.com.br/cidade/natal-em-uberaba-tera-seis-noites-de-atrac-es-gratuitas-veja-as-datas-e-a-programac-o-1.678515'
),
(
  'ecau-dancas',
  'Ecau: noite de danças',
  'Os alunos de dança encerram o ano letivo da escola, a partir das 19h30. Entrada gratuita.',
  $d$A última apresentação da série "Do ensaio ao aplauso!" fica com o curso de danças, no Teatro Experimental.$d$ || E'\n\n' ||
  $d$O espetáculo é aberto ao público, na Rua Padre Zeferino, 988, Fabrício.$d$,
  '2026-12-17 19:30:00-03',
  '2026-12-17 23:59:00-03',
  true,
  'Teatro Experimental de Uberaba',
  'Rua Padre Zeferino, 988, Fabrício, Uberaba',
  'Teatro Experimental de Uberaba, Rua Padre Zeferino 988, Fabrício, Uberaba, MG',
  'Grátis',
  true,
  'Cultura',
  array['familia'],
  'Jornal da Manhã',
  'https://jmonline.com.br/cidade/escola-de-cultura-e-arte-de-uberaba-encerra-ano-letivo-com-cinco-dias-de-apresentac-es-gratuitas-1.690744'
),
(
  'show-renato-daniel-parque',
  'Renato e Daniel no Parque Fernando Costa',
  'Show gratuito das 20h às 22h, com repertório variado, na programação de Natal do parque.',
  $d$Renato e Daniel abrem a série de cinco apresentações gratuitas anunciadas para o Parque Fernando Costa.$d$ || E'\n\n' ||
  $d$O horário publicado é das 20h às 22h.$d$,
  '2026-12-18 20:00:00-03',
  '2026-12-18 22:00:00-03',
  true,
  'Parque Fernando Costa',
  'Parque Fernando Costa, Uberaba',
  'Parque Fernando Costa, Uberaba, MG',
  'Grátis',
  true,
  'Show',
  array['show', 'natal'],
  'G1 Triângulo',
  'https://g1.globo.com/mg/triangulo-mineiro/noticia/2026/12/03/mais-de-1-milhao-de-luzes-de-natal-serao-acesas-no-parque-fernando-costa.ghtml'
),
(
  'show-edson-santana-parque',
  'Edson Santana no Parque Fernando Costa',
  'Show gratuito de rock, das 20h às 22h, na série de Natal do parque.',
  $d$Edson Santana é a atração de sábado, 19 de dezembro, no Parque Fernando Costa.$d$ || E'\n\n' ||
  $d$A apresentação anunciada vai das 20h às 22h e não cobra entrada.$d$,
  '2026-12-19 20:00:00-03',
  '2026-12-19 22:00:00-03',
  true,
  'Parque Fernando Costa',
  'Parque Fernando Costa, Uberaba',
  'Parque Fernando Costa, Uberaba, MG',
  'Grátis',
  true,
  'Show',
  array['show', 'natal'],
  'G1 Triângulo',
  'https://g1.globo.com/mg/triangulo-mineiro/noticia/2026/12/03/mais-de-1-milhao-de-luzes-de-natal-serao-acesas-no-parque-fernando-costa.ghtml'
),
(
  'festival-brilhar-uftm',
  'Festival Brilhar na UFTM',
  'Noite do Projeto Bola de Ouro no Anfiteatro Esmeralda, das 19h às 21h. O preço não foi publicado.',
  $d$O Festival Brilhar ocupa o Anfiteatro Esmeralda da UFTM para uma mostra do Projeto Bola de Ouro.$d$ || E'\n\n' ||
  $d$A agenda informa início às 19h e término às 21h, na Avenida Frei Paulino. O valor do ingresso não aparece na ficha consultada.$d$,
  '2026-12-19 19:00:00-03',
  '2026-12-19 21:00:00-03',
  true,
  'Anfiteatro Esmeralda - UFTM',
  'Avenida Frei Paulino, Uberaba',
  'Anfiteatro Esmeralda UFTM, Avenida Frei Paulino, Uberaba, MG',
  null,
  false,
  'Show',
  array['show'],
  'Curtoo',
  'https://www.curtoo.com/agenda/3708/uberaba/festival-brilhar-projeto-bola-de-ouro'
),
(
  'natal-calcadao-artur-machado',
  'Natal no Calçadão Artur Machado',
  'Última noite gratuita do calendário municipal, com show de samba e comércio em horário estendido.',
  $d$O encerramento das seis noites do Natal Uberaba 2026 fica no Calçadão, próximo às Casas Pernambucanas.$d$ || E'\n\n' ||
  $d$A programação anunciada inclui show de samba. O horário de início não foi publicado nesse calendário.$d$,
  '2026-12-20 12:00:00-03',
  '2026-12-20 23:59:00-03',
  false,
  'Calçadão da Rua Artur Machado',
  'Calçadão da Rua Artur Machado, próximo às Casas Pernambucanas, Centro, Uberaba',
  'Calçadão Rua Artur Machado, Centro, Uberaba, MG',
  'Grátis',
  true,
  'Natal',
  array['natal', 'show'],
  'Jornal da Manhã',
  'https://jmonline.com.br/cidade/natal-em-uberaba-tera-seis-noites-de-atrac-es-gratuitas-veja-as-datas-e-a-programac-o-1.678515'
),
(
  'alegria-danca-uftm',
  'Espetáculo de dança Alegria',
  'O Gaia Centro de Arte e Danças apresenta o espetáculo às 19h na UFTM. O preço não foi publicado.',
  $d$O espetáculo Alegria ocupa o Anfiteatro Esmeralda da UFTM das 19h às 22h. A produção convida famílias.$d$ || E'\n\n' ||
  $d$O endereço anunciado é a Avenida Frei Paulino, 30, Nossa Senhora da Abadia. O valor do ingresso não aparece na página consultada.$d$,
  '2026-12-20 19:00:00-03',
  '2026-12-20 22:00:00-03',
  true,
  'Anfiteatro Esmeralda - UFTM',
  'Avenida Frei Paulino, 30, Nossa Senhora da Abadia, Uberaba',
  'Anfiteatro Esmeralda UFTM, Avenida Frei Paulino 30, Uberaba, MG',
  null,
  false,
  'Dança',
  array['familia'],
  'Sympla',
  'https://www.sympla.com.br/evento/alegria-um-espetaculo-de-danca-para-celebra-a-vida-em-movimento/3627830'
),
(
  'show-charles-jr-parque',
  'Charles Jr. no Parque Fernando Costa',
  'Show gratuito das 20h às 22h, na série de Natal do parque de exposições.',
  $d$Charles Jr. é a atração de 23 de dezembro no Parque Fernando Costa.$d$ || E'\n\n' ||
  $d$A apresentação anunciada vai das 20h às 22h, com entrada gratuita.$d$,
  '2026-12-23 20:00:00-03',
  '2026-12-23 22:00:00-03',
  true,
  'Parque Fernando Costa',
  'Parque Fernando Costa, Uberaba',
  'Parque Fernando Costa, Uberaba, MG',
  'Grátis',
  true,
  'Show',
  array['show', 'natal'],
  'G1 Triângulo',
  'https://g1.globo.com/mg/triangulo-mineiro/noticia/2026/12/03/mais-de-1-milhao-de-luzes-de-natal-serao-acesas-no-parque-fernando-costa.ghtml'
),
(
  'show-lucio-parque',
  'Lúcio no Parque Fernando Costa',
  'Show gratuito de música sertaneja no dia de Natal, das 20h às 22h.',
  $d$Lúcio se apresenta no Parque Fernando Costa no dia 25 de dezembro.$d$ || E'\n\n' ||
  $d$O horário publicado é das 20h às 22h. A entrada é gratuita.$d$,
  '2026-12-25 20:00:00-03',
  '2026-12-25 22:00:00-03',
  true,
  'Parque Fernando Costa',
  'Parque Fernando Costa, Uberaba',
  'Parque Fernando Costa, Uberaba, MG',
  'Grátis',
  true,
  'Show',
  array['show', 'natal', 'familia'],
  'G1 Triângulo',
  'https://g1.globo.com/mg/triangulo-mineiro/noticia/2026/12/03/mais-de-1-milhao-de-luzes-de-natal-serao-acesas-no-parque-fernando-costa.ghtml'
),
(
  'show-peixinho-parque',
  'Peixinho no Parque Fernando Costa',
  'Pop rock gratuito das 20h às 22h. É a última apresentação anunciada da série.',
  $d$Peixinho encerra os cinco shows gratuitos do Parque Fernando Costa.$d$ || E'\n\n' ||
  $d$A apresentação anunciada é de pop rock, das 20h às 22h, com entrada gratuita.$d$,
  '2026-12-26 20:00:00-03',
  '2026-12-26 22:00:00-03',
  true,
  'Parque Fernando Costa',
  'Parque Fernando Costa, Uberaba',
  'Parque Fernando Costa, Uberaba, MG',
  'Grátis',
  true,
  'Show',
  array['show', 'natal'],
  'G1 Triângulo',
  'https://g1.globo.com/mg/triangulo-mineiro/noticia/2026/12/03/mais-de-1-milhao-de-luzes-de-natal-serao-acesas-no-parque-fernando-costa.ghtml'
);

alter table public.news_articles disable trigger news_articles_guard;

insert into public.news_articles (
  title, slug, summary, body, reading_minutes, sources, status,
  generated_by_ai, cluster_key, published_at, category
) values
(
  'Temporal derruba ao menos 28 árvores em Uberaba',
  'temporal-arvores-uberaba',
  'A chuva de quarta, com granizo e vento, bloqueou vias. Cinco ocorrências envolveram fios energizados.',
  $n$A chuva forte de quarta-feira, 2 de dezembro, chegou com granizo e rajadas de vento. Um balanço parcial da Defesa Civil e do Corpo de Bombeiros aponta pelo menos 28 árvores no chão, outras quatro em risco e um outdoor que cedeu.$n$ || E'\n\n' ||
  $n$Cinco registros envolveram fios energizados. Árvores atingiram carros, muros e casas. Entre os pontos citados estão a avenida Pará e a rua Acre, no Vila Santa Maria, a avenida Getúlio Guaritá e escolas nas ruas Antônio Queiroz Costa e Duque de Caxias. Esse primeiro levantamento não registra vítimas.$n$ || E'\n\n' ||
  $n$A Prefeitura acionou o Grupo de Resposta a Desastres e o Comitê de Efeitos Climáticos. A prefeita Elisa Araújo acompanhou ocorrências no Abadia e perto do Parque das Acácias.$n$ || E'\n\n' ||
  $n$Uma reunião com o secretário Weber de Almeida Januário e o vice-prefeito Mauricinho de Sá alinhou Defesa Civil, Guarda Municipal, trânsito, Bombeiros, Sesurb, Semam e Codau. As equipes seguem na desobstrução.$n$,
  1,
  jsonb_build_array(jsonb_build_object(
    'title', 'Temporal derruba árvores e interdita pontos de Uberaba',
    'outlet', 'Jornal da Manhã',
    'url', 'https://jmonline.com.br/policia/temporal-derruba-pelo-menos-28-arvores-e-deixa-pontos-de-uberaba-interditados-1.689990',
    'published_at', '2026-12-02T12:56:00-03:00'
  )),
  'published',
  false,
  'temporal-arvores-uberaba',
  '2026-12-02 12:56:00-03',
  'Clima'
),
(
  'Parque Fernando Costa acende mais de um milhão de luzes',
  'luzes-natal-parque-fernando-costa',
  'A abertura é em 14 de dezembro, às 19h, com a Caravana da Coca-Cola. Shows locais começam no dia 18.',
  $n$O Parque Fernando Costa acende a decoração de Natal na segunda-feira, 14 de dezembro, a partir das 19h. São mais de um milhão de microlâmpadas, em evento gratuito.$n$ || E'\n\n' ||
  $n$Na abertura passa a Caravana da Coca-Cola, com caminhões iluminados e o Papai Noel. O público também encontra feira de artesanato, comida típica e seis food trucks.$n$ || E'\n\n' ||
  $n$De 18 de dezembro em diante há cinco shows gratuitos, das 20h às 22h: Renato e Daniel no dia 18, Edson Santana no dia 19, Charles Jr. no dia 23, Lúcio no dia 25 e Peixinho no dia 26.$n$ || E'\n\n' ||
  $n$A mesma reportagem registra que o show de luzes da Igreja São Domingos já ocorre aos sábados e domingos, das 20h às 23h, com exibições a cada cerca de 15 minutos.$n$,
  1,
  jsonb_build_array(jsonb_build_object(
    'title', 'Mais de 1 milhão de luzes de Natal no Parque Fernando Costa',
    'outlet', 'G1 Triângulo',
    'url', 'https://g1.globo.com/mg/triangulo-mineiro/noticia/2026/12/03/mais-de-1-milhao-de-luzes-de-natal-serao-acesas-no-parque-fernando-costa.ghtml',
    'published_at', '2026-12-03T02:00:00-03:00'
  )),
  'published',
  false,
  'luzes-natal-parque-fernando-costa',
  '2026-12-03 02:00:00-03',
  'Cultura'
),
(
  'Ecau encerra o ano com cinco noites gratuitas',
  'ecau-encerra-ano-letivo',
  'Alunos sobem ao palco nos dias 7, 8, 9, 10 e 17 de dezembro, sempre a partir das 19h30, no Fabrício.',
  $n$A Escola de Cultura e Arte de Uberaba fecha 2026 com a série "Do ensaio ao aplauso!". As apresentações são gratuitas e abertas ao público.$n$ || E'\n\n' ||
  $n$O lugar é o Teatro Experimental, na Rua Padre Zeferino, 988, bairro Fabrício, a partir das 19h30.$n$ || E'\n\n' ||
  $n$Dia 7: canto coral, piano e teatro. Dia 8: teclado e violino. Dia 9: acordeon, cavaco, coral, Orquestra Popular de Alunos, metais e saxofone. Dia 10: violão. Dia 17: danças.$n$ || E'\n\n' ||
  $n$Nos dias 8 e 10, no mesmo horário, a professora Elizabeth Finholdt dá uma oficina de impressão, também gratuita. A escola é ligada à Fundação Cultural de Uberaba.$n$,
  1,
  jsonb_build_array(jsonb_build_object(
    'title', 'Ecau encerra o ano letivo com apresentações gratuitas',
    'outlet', 'Jornal da Manhã',
    'url', 'https://jmonline.com.br/cidade/escola-de-cultura-e-arte-de-uberaba-encerra-ano-letivo-com-cinco-dias-de-apresentac-es-gratuitas-1.690744',
    'published_at', '2026-12-03T18:51:00-03:00'
  )),
  'published',
  false,
  'ecau-encerra-ano-letivo',
  '2026-12-03 18:51:00-03',
  'Cultura'
),
(
  'Dengue em Uberaba chega a 217 casos confirmados',
  'dengue-uberaba-217-casos',
  'O boletim de sexta traz seis confirmações a mais do que em 30 de novembro. As notificações passaram de 8,5 mil.',
  $n$A Secretaria Municipal de Saúde divulgou nesta sexta-feira, 4 de dezembro, novo boletim da dengue. Uberaba tem 217 diagnósticos confirmados. Em 30 de novembro eram 211.$n$ || E'\n\n' ||
  $n$As suspeitas também cresceram. No Sinan, as notificações foram de 8.292 para 8.595 em quatro dias. São 303 registros novos.$n$ || E'\n\n' ||
  $n$Os dois boletins não apontam mortes pela doença no município.$n$ || E'\n\n' ||
  $n$A orientação segue a mesma: eliminar recipientes com água parada, manter a caixa-d'água tampada e revisar quintais e áreas externas.$n$,
  1,
  jsonb_build_array(jsonb_build_object(
    'title', 'Dengue chega a 217 casos confirmados em Uberaba',
    'outlet', 'Folha de Uberaba',
    'url', 'https://www.folhauberaba.com.br/dengue-chega-a-217-casos-confirmados-em-uberaba-notificacoes-passam-de-85-mil/',
    'published_at', '2026-12-04T12:00:00-03:00'
  )),
  'published',
  false,
  'dengue-uberaba-217-casos',
  '2026-12-04 12:00:00-03',
  'Saúde'
),
(
  'Reservatórios de Uberaba ficam em 39,8% e seguem abertos',
  'reservatorios-uberaba-atencao',
  'A Codau manteve o abastecimento liberado nesta sexta. O índice da noite de quinta está no nível de atenção.',
  $n$Todos os reservatórios de Uberaba continuam abertos nesta sexta-feira, 4 de dezembro, dentro do Plano de Contingenciamento. Na noite de quinta, o índice estava em 39,8%.$n$ || E'\n\n' ||
  $n$Esse percentual coloca o abastecimento no nível de atenção da Codau. A companhia pede economia e menos desperdício.$n$ || E'\n\n' ||
  $n$O consumo costuma subir no fim de semana. A Codau trata a colaboração de quem mora na cidade como parte do que segura o sistema.$n$ || E'\n\n' ||
  $n$A orientação para a caixa-d'água: imóveis com até cinco pessoas devem ter reservatório de pelo menos 1.000 litros.$n$,
  1,
  jsonb_build_array(jsonb_build_object(
    'title', 'Reservatórios de Uberaba seguem abertos em nível de atenção',
    'outlet', 'Jornal da Manhã',
    'url', 'https://jmonline.com.br/cidade/reservatorios-de-uberaba-seguem-abertos-mas-nivel-de-agua-entra-em-atenc-o-1.690790',
    'published_at', '2026-12-04T07:51:00-03:00'
  )),
  'published',
  false,
  'reservatorios-uberaba-atencao',
  '2026-12-04 07:51:00-03',
  'Cidade'
),
(
  'Palacete José Caetano Borges será restaurado',
  'palacete-jose-caetano-borges',
  'O Comdesu aprovou R$ 16,2 milhões do Grupo Ceres para recuperar o casarão tombado e abrir parte dele à visita.',
  $n$O Conselho Municipal de Desenvolvimento Econômico e Social aprovou na quarta-feira, 2 de dezembro, R$ 16,2 milhões do Grupo Ceres para restaurar o Palacete José Caetano Borges. A Prefeitura informou o projeto em nota. Ainda não há data para o início da obra.$n$ || E'\n\n' ||
  $n$O prédio, na rua Tristão de Castro, pertence ao município e foi tombado em 2008. Está fechado há mais de seis anos. A casa se liga à história da seleção do gado zebu.$n$ || E'\n\n' ||
  $n$O plano recupera partes históricas e cria um espaço de atendimento da empresa, que trabalha com soluções financeiras do agronegócio. Uma área fica para exposições, com visita pública. A obra está estimada em 24 meses.$n$ || E'\n\n' ||
  $n$Antes de começar, a doação do imóvel ao grupo depende de autorização da Câmara, e o restauro precisa passar pelo Conselho de Patrimônio Histórico e Artístico de Uberaba.$n$ || E'\n\n' ||
  $n$Na mesma reunião, o conselho aprovou o Campo Ceres no Parque Tecnológico, na avenida Dr. Randolfo Borges Júnior: R$ 38,99 milhões, 10,9 mil metros quadrados, estimativa de 40 empregos diretos e 80 indiretos. O grupo se comprometeu a aplicar até R$ 324 mil em startups alinhadas ao parque.$n$,
  1,
  jsonb_build_array(jsonb_build_object(
    'title', 'Palacete histórico de Uberaba terá restauração',
    'outlet', 'G1 Triângulo',
    'url', 'https://g1.globo.com/mg/triangulo-mineiro/noticia/2026/12/04/com-investimento-de-r-16-milhoes-palacete-historico-sera-restaurado-no-centro-de-uberaba.ghtml',
    'published_at', '2026-12-04T07:00:00-03:00'
  )),
  'published',
  false,
  'palacete-jose-caetano-borges',
  '2026-12-04 07:00:00-03',
  'Cidade'
),
(
  'Festival literário de Uberaba abre com entrada gratuita',
  'festival-literario-uberaba',
  'A primeira edição reúne 63 profissionais nesta sexta e no sábado, com mesas, oficinas e atividades para crianças.',
  $n$O FLi Uberaba, primeiro festival literário da cidade, começou nesta sexta-feira, 4 de dezembro, sem cobrança de entrada. A programação continua no sábado.$n$ || E'\n\n' ||
  $n$Na sexta, a Fundação Cultural, na Praça Rui Barbosa, 356, abre às 19h com o lançamento de um livro sobre Antônio Carlos Marques, apresentação da Companhia de Reis Batalhão do Oriente, a exposição de bandeiras de Folia de Reis e, às 20h, slams de poesia.$n$ || E'\n\n' ||
  $n$No sábado, a Praça Frei Eugênio recebe a maior parte da agenda, desde as 9h30. Há homenagem a Mário de Ascenção Palmério, Antônio Borges Sampaio e José Mendonça, quatro mesas no Centro Cultural Sesiminas e roda de choro às 19h30.$n$ || E'\n\n' ||
  $n$A faixa infantil, FLIUzinha, traz contação de histórias. O livro "Uberaba para Colorir" terá 100 exemplares, que podem ser trocados por 2 litros de leite destinados a doação.$n$,
  1,
  jsonb_build_array(jsonb_build_object(
    'title', 'Começa o 1º Festival Literário de Uberaba',
    'outlet', 'G1 Triângulo',
    'url', 'https://g1.globo.com/mg/triangulo-mineiro/noticia/2026/12/04/comeca-o-1o-festival-literario-de-uberaba-veja-a-programacao-completa.ghtml',
    'published_at', '2026-12-04T17:37:00-03:00'
  )),
  'published',
  false,
  'festival-literario-uberaba',
  '2026-12-04 17:37:00-03',
  'Cultura'
),
(
  'Uberaba soma 83 ocorrências com árvores e segue em alerta',
  'ocorrencias-arvores-uberaba',
  'Até esta sexta eram 35 quedas, 36 galhos quebrados e 12 árvores em risco. A previsão indica mais chuva.',
  $n$O Comitê de Efeitos Climáticos contabilizou, até esta sexta-feira, 4 de dezembro, 83 ocorrências com árvores. O total inclui os estragos do temporal de 2 de dezembro.$n$ || E'\n\n' ||
  $n$São 35 árvores caídas, 36 casos de galhos quebrados e 12 árvores com risco de queda. Sessenta e cinco atendimentos já terminaram. Dois continuam, doze aguardam equipe e quatro dependem só da limpeza.$n$ || E'\n\n' ||
  $n$O trabalho junta Sesurb, Defesa Civil, Corpo de Bombeiros, Codau e Cemig.$n$ || E'\n\n' ||
  $n$A previsão elaborada pela professora Alcione Wagner aponta de 50 a 100 milímetros entre sexta e domingo, com chance de pancadas, raios e vento. As mínimas ficam entre 19°C e 20°C e as máximas podem chegar a 31°C.$n$ || E'\n\n' ||
  $n$O coordenador da Defesa Civil, Eliel Miranda, pede atenção sobretudo à tarde e à noite, porque a chuva pode concentrar volume em pouco tempo.$n$,
  1,
  jsonb_build_array(jsonb_build_object(
    'title', 'Uberaba em alerta de chuva após 83 ocorrências com árvores',
    'outlet', 'Folha de Uberaba',
    'url', 'https://www.folhauberaba.com.br/previsao-de-chuva-e-temporais-coloca-uberaba-em-alerta-cidade-registra-83-ocorrencias-com-arvores/',
    'published_at', '2026-12-04T12:00:00-03:00'
  )),
  'published',
  false,
  'ocorrencias-arvores-uberaba',
  '2026-12-04 12:00:00-03',
  'Clima'
),
(
  'Feira da Abadia oferece vacina e testes neste domingo',
  'feira-abadia-servicos-domingo',
  'O Todos por Uberaba na Feira começa às 8h, com corte de cabelo, glicemia, vacinas e uma apresentação de dança.',
  $n$A Feira da Abadia recebe neste domingo, 6 de dezembro, mais uma edição do Todos por Uberaba na Feira. O atendimento começa às 8h.$n$ || E'\n\n' ||
  $n$Estão previstos corte de cabelo, medição de pressão e teste de glicemia, sem cobrança. O Vacimóvel leva vacinas do calendário de rotina, inclusive contra a Covid-19.$n$ || E'\n\n' ||
  $n$A programação inclui o Grupo de Dança CQC e sorteio de brindes doados pelos feirantes.$n$ || E'\n\n' ||
  $n$A ação é da Secretaria de Governo, com Agronegócio, Saúde, a Associação dos Feirantes e a Fundação Cultural.$n$,
  1,
  jsonb_build_array(jsonb_build_object(
    'title', 'Feira da Abadia terá vacina, corte de cabelo e testes',
    'outlet', 'Jornal da Manhã',
    'url', 'https://jmonline.com.br/cidade/feira-da-abadia-tera-vacina-corte-de-cabelo-e-testes-de-saude-de-graca-neste-domingo-1.691178',
    'published_at', '2026-12-04T16:38:00-03:00'
  )),
  'published',
  false,
  'feira-abadia-servicos-domingo',
  '2026-12-04 16:38:00-03',
  'Cidade'
);

alter table public.news_articles enable trigger news_articles_guard;
