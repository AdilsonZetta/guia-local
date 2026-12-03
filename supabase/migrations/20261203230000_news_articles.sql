-- Notícias de Uberaba. Toda inserção nasce como rascunho.
-- Só um administrador autenticado consegue publicar. A função news-drafts
-- usa a service role (auth.uid() nulo) e portanto não publica.
-- Esta migração fica no repositório. Não aplicar em produção até a revisão.

create table public.news_articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null,
  summary text not null,
  body text not null,
  reading_minutes integer not null default 1,
  sources jsonb not null default '[]'::jsonb,
  status text not null default 'draft',
  generated_by_ai boolean not null default true,
  cluster_key text not null,
  created_by uuid references public.profiles (id) on delete set null,
  published_at timestamptz,
  published_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint news_articles_title_len check (char_length(title) between 8 and 180),
  constraint news_articles_slug_len check (char_length(slug) between 3 and 96),
  constraint news_articles_slug_shape check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint news_articles_summary_len check (char_length(summary) between 20 and 400),
  constraint news_articles_body_len check (char_length(body) between 120 and 12000),
  constraint news_articles_reading check (reading_minutes between 1 and 30),
  constraint news_articles_status check (status in ('draft', 'published', 'rejected')),
  constraint news_articles_sources_array check (
    jsonb_typeof(sources) = 'array'
    and jsonb_array_length(sources) between 1 and 8
  ),
  constraint news_articles_slug_key unique (slug)
);

create index news_articles_published_idx
  on public.news_articles (published_at desc)
  where status = 'published';

create index news_articles_status_created_idx
  on public.news_articles (status, created_at desc);

create unique index news_articles_open_cluster_idx
  on public.news_articles (cluster_key)
  where status in ('draft', 'published');

create index news_articles_created_by_idx on public.news_articles (created_by);
create index news_articles_published_by_idx on public.news_articles (published_by);

create or replace function private.news_body_copies_source(body text, sources jsonb)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  excerpt text;
  normalized_body text;
  normalized_excerpt text;
  start_at integer;
begin
  if jsonb_typeof(sources) is distinct from 'array' then
    return false;
  end if;
  normalized_body := lower(regexp_replace(coalesce(body, ''), '\s+', ' ', 'g'));
  for excerpt in
    select coalesce(item->>'excerpt', '')
    from jsonb_array_elements(sources) as item
  loop
    normalized_excerpt := lower(regexp_replace(excerpt, '\s+', ' ', 'g'));
    if char_length(normalized_excerpt) < 80 then
      continue;
    end if;
    if position(normalized_excerpt in normalized_body) > 0 then
      return true;
    end if;
    start_at := 1;
    while start_at + 79 <= char_length(normalized_excerpt) loop
      if position(substr(normalized_excerpt, start_at, 80) in normalized_body) > 0 then
        return true;
      end if;
      start_at := start_at + 40;
    end loop;
  end loop;
  return false;
end;
$$;

revoke all on function private.news_body_copies_source(text, jsonb) from public, anon, authenticated;

create or replace function private.guard_news_article()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.status is distinct from 'draft' then
      raise exception 'Notícia nova entra como rascunho. A publicação é feita por um administrador.'
        using errcode = '42501';
    end if;
    new.published_at := null;
    new.published_by := null;
  elsif new.status = 'published' and old.status is distinct from 'published' then
    if auth.uid() is null or not private.is_admin() then
      raise exception 'Só um administrador pode publicar uma notícia.'
        using errcode = '42501';
    end if;
    new.published_at := now();
    new.published_by := auth.uid();
  elsif new.status is distinct from old.status then
    if auth.uid() is null and new.status is distinct from 'draft' then
      raise exception 'A função de notícias só grava rascunho.'
        using errcode = '42501';
    end if;
    if auth.uid() is not null and not private.is_admin() then
      raise exception 'Só um administrador pode mudar o estado da notícia.'
        using errcode = '42501';
    end if;
    if new.status is distinct from 'published' then
      new.published_at := null;
      new.published_by := null;
    end if;
  end if;

  if private.news_body_copies_source(new.body, new.sources) then
    raise exception 'O texto repete um trecho da fonte. Reescreva com palavras próprias.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger news_articles_guard
  before insert or update on public.news_articles
  for each row execute function private.guard_news_article();

create trigger news_articles_updated
  before update on public.news_articles
  for each row execute function private.set_updated_at();

alter table public.news_articles enable row level security;

create policy news_articles_read on public.news_articles
  for select
  to anon, authenticated
  using (
    status = 'published'
    or (select private.is_admin())
  );

create policy news_articles_admin_insert on public.news_articles
  for insert
  to authenticated
  with check ((select private.is_admin()) and status = 'draft');

create policy news_articles_admin_update on public.news_articles
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy news_articles_admin_delete on public.news_articles
  for delete
  to authenticated
  using ((select private.is_admin()));

-- Public feed omits source excerpts so the original wording stays in the admin.
create view public.news_feed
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
  ) as sources
from public.news_articles
where status = 'published';

grant select on public.news_feed to anon, authenticated;

revoke all on table public.news_articles from public;
grant select on table public.news_articles to anon, authenticated;
grant insert, update, delete on table public.news_articles to authenticated;
grant all on table public.news_articles to service_role;
