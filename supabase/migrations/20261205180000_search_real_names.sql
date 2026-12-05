-- Hide placeholder names (".", single letters) from public search.
-- Six active rows match: empresa, empresa-2, empresa-3, empresa-6, e, m.
-- They stay in the table.

create or replace function public.search_businesses(
  p_query text default null,
  p_category text default null,
  p_neighborhood text default null,
  p_home_service boolean default false,
  p_receiving boolean default false,
  p_min_rating numeric default 0,
  p_sort text default 'relevance',
  p_status text default null,
  p_include_inactive boolean default false,
  p_ids uuid[] default null,
  p_limit integer default 20,
  p_offset integer default 0
) returns jsonb
language plpgsql
stable
security invoker
set search_path = public, extensions
as $$
declare
  v_limit int := least(greatest(coalesce(p_limit, 20), 1), 100);
  v_offset int := greatest(coalesce(p_offset, 0), 0);
  v_term text := left(public.f_unaccent(lower(btrim(coalesce(p_query, '')))), 120);
  v_sort text := case
    when p_sort in ('rating', 'recent', 'relevance') then p_sort
    else 'relevance'
  end;
  v_phrase text := replace(replace(replace(v_term, '\', '\\'), '%', '\%'), '_', '\_');
  v_result jsonb;
begin
  with filtered as materialized (
    select
      b.id,
      b.created_at,
      b.featured,
      b.name,
      b.search_text,
      stats.avg_rating,
      stats.review_count,
      stats.awaiting_reply_count,
      public.business_display_rating(stats.avg_rating, stats.review_count, b.google_rating) as display_rating,
      case
        when coalesce(stats.review_count, 0) > 0 then stats.review_count
        else coalesce(b.google_review_count, 0)
      end as display_count
    from public.businesses b
    left join public.categories c on c.id = b.category_id
    left join public.neighborhoods n on n.id = b.neighborhood_id
    left join (
      select
        r.business_id,
        avg(r.rating)::numeric as avg_rating,
        count(*)::int as review_count,
        count(*) filter (where r.reply_text is null)::int as awaiting_reply_count
      from public.reviews r
      where r.status = 'published'
      group by r.business_id
    ) stats on stats.business_id = b.id
    where (p_ids is null or b.id = any (p_ids))
      and (
        coalesce(p_include_inactive, false)
        or (b.status = 'active' and b.is_paused = false)
      )
      and (
        coalesce(p_include_inactive, false)
        or (
          char_length(btrim(b.name)) >= 2
          and btrim(b.name) !~ '^[.\s·•\-–—]+$'
        )
      )
      and (
        p_status is null
        or btrim(p_status) = ''
        or b.status::text = p_status
      )
      and (
        p_category is null
        or btrim(p_category) = ''
        or c.slug = p_category
        or b.category_id::text = p_category
      )
      and (
        p_neighborhood is null
        or btrim(p_neighborhood) = ''
        or n.slug = p_neighborhood
        or exists (
          select 1
          from public.business_service_areas a
          join public.neighborhoods sn on sn.id = a.neighborhood_id
          where a.business_id = b.id
            and sn.slug = p_neighborhood
        )
      )
      and (not coalesce(p_home_service, false) or b.home_service)
      and (not coalesce(p_receiving, false) or public.is_receiving_now(b))
      and (
        coalesce(p_min_rating, 0) <= 0
        or public.business_display_rating(stats.avg_rating, stats.review_count, b.google_rating) >= p_min_rating
      )
      and (
        v_term = ''
        or not exists (
          select 1
          from unnest(regexp_split_to_array(v_term, '\s+')) raw_token
          cross join lateral (
            select replace(replace(replace(raw_token, '\', '\\'), '%', '\%'), '_', '\_') as token
          ) escaped
          where char_length(raw_token) >= 2
            and b.search_text not like '%' || escaped.token || '%' escape '\'
            and public.f_unaccent(lower(coalesce(c.name, ''))) not like '%' || escaped.token || '%' escape '\'
        )
      )
  ),
  ranked as (
    select
      id,
      avg_rating,
      review_count,
      awaiting_reply_count,
      row_number() over (
        order by
          case when v_sort = 'recent' then created_at end desc nulls last,
          case when v_sort = 'rating' then display_rating end desc nulls last,
          case when v_sort = 'rating' then display_count end desc nulls last,
          case
            when v_sort = 'relevance' and v_term <> '' and search_text like '%' || v_phrase || '%' escape '\'
              then 1
            else 0
          end desc,
          featured desc,
          name asc,
          id asc
      ) as ord
    from filtered
  )
  select jsonb_build_object(
    'total', (select count(*)::int from filtered),
    'rows', (
      select coalesce(jsonb_agg(payload order by ord), '[]'::jsonb)
      from (
        select
          ranked.ord,
          to_jsonb(b) || jsonb_build_object(
            'categories',
            case
              when c.id is null then null
              else jsonb_build_object('id', c.id, 'name', c.name, 'slug', c.slug, 'icon', c.icon)
            end,
            'neighborhoods',
            case
              when n.id is null then null
              else jsonb_build_object('id', n.id, 'name', n.name, 'slug', n.slug)
            end,
            'business_stats',
            jsonb_build_object(
              'business_id', b.id,
              'avg_rating', coalesce(ranked.avg_rating, 0),
              'review_count', coalesce(ranked.review_count, 0),
              'awaiting_reply_count', coalesce(ranked.awaiting_reply_count, 0)
            )
          ) as payload
        from ranked
        join public.businesses b on b.id = ranked.id
        left join public.categories c on c.id = b.category_id
        left join public.neighborhoods n on n.id = b.neighborhood_id
        where ranked.ord > v_offset
          and ranked.ord <= v_offset + v_limit
      ) page
    )
  )
  into v_result;

  return coalesce(v_result, jsonb_build_object('total', 0, 'rows', '[]'::jsonb));
end;
$$;

