-- Optional home placement. 1 is the compact featured block.
-- 2 and up lead the "Em destaque" rail, lowest number first.
alter table public.businesses
  add column if not exists home_pin smallint;

comment on column public.businesses.home_pin is
  'Posição fixa na home. 1 é o bloco de destaque. A partir de 2, a ordem da faixa Em destaque. Nulo segue a ordem normal.';

create unique index if not exists businesses_home_pin_key
  on public.businesses (home_pin)
  where home_pin is not null;
