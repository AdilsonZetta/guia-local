import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { classifyBusiness, fold } from '../src/lib/taxonomy-classify.ts'
import { TAXONOMY } from '../src/lib/taxonomy.ts'

type Row = {
  slug: string
  name: string
  google_category: string
  old_slug: string
  old_name: string
}

const source = process.argv[2] || '/tmp/businesses.json'
const rows = JSON.parse(readFileSync(source, 'utf8')) as Row[]

function csvCell(value: string) {
  const text = value ?? ''
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`
  return text
}

function sqlText(value: string) {
  return `'${value.replaceAll("'", "''")}'`
}

const classified: string[] = []
const unclassified: string[] = []
const perCategory = new Map<string, number>()
const unmatched = new Map<string, number>()

for (const row of rows) {
  const result = classifyBusiness({
    slug: row.slug,
    name: row.name,
    googleCategory: row.google_category,
    oldSlug: row.old_slug,
  })
  if (!result.primary) {
    unclassified.push(
      [row.slug, row.name, row.old_name, row.google_category, 'Sem categoria ou subcategoria sustentada pelo nome, pela categoria do Google ou pela categoria anterior.'].map(csvCell).join(','),
    )
    const key = row.google_category || '(vazio)'
    unmatched.set(key, (unmatched.get(key) ?? 0) + 1)
    continue
  }
  const extras = result.extras
    .map((item) => {
      const category = TAXONOMY.find((entry) => entry.slug === item.category)
      const sub = category?.subcategories.find((entry) => entry.slug === item.subcategory)
      return `${category?.name ?? item.category} / ${sub?.name ?? item.subcategory}`
    })
    .join(' | ')
  const category = TAXONOMY.find((entry) => entry.slug === result.primary?.category)
  const sub = category?.subcategories.find((entry) => entry.slug === result.primary?.subcategory)
  perCategory.set(category?.name ?? '', (perCategory.get(category?.name ?? '') ?? 0) + 1)
  classified.push(
    [
      row.slug,
      row.name,
      row.old_name,
      category?.name ?? '',
      sub?.name ?? '',
      extras,
      result.primary.evidence,
      result.primary.confidence,
    ].map(csvCell).join(','),
  )
}

const header = 'slug,nome,categoria_anterior,categoria,subcategoria,classificacoes_extras,evidencia,confianca'
const unclassifiedHeader = 'slug,nome,categoria_anterior,categoria_google,motivo'
mkdirSync('supabase/taxonomy', { recursive: true })
writeFileSync('supabase/taxonomy/classificacoes.csv', `${header}\n${classified.join('\n')}\n`)
writeFileSync('supabase/taxonomy/sem-classificacao.csv', `${unclassifiedHeader}\n${unclassified.join('\n')}\n`)

const values: string[] = []
for (const row of rows) {
  const result = classifyBusiness({
    slug: row.slug,
    name: row.name,
    googleCategory: row.google_category,
    oldSlug: row.old_slug,
  })
  const items = result.primary ? [result.primary, ...result.extras] : []
  for (const item of items) {
    values.push(
      `(${sqlText(row.slug)}, ${sqlText(item.category)}, ${sqlText(item.subcategory)}, ${item.primary ? 'true' : 'false'}, ${sqlText(item.evidence)}, ${sqlText(item.confidence)})`,
    )
  }
}

const slugs = [...new Set(rows.map((row) => row.slug))]
const deletes: string[] = []
for (let index = 0; index < slugs.length; index += 500) {
  const slice = slugs.slice(index, index + 500).map((slug) => `(${sqlText(slug)})`).join(',\n  ')
  deletes.push(`delete from public.business_classifications c
using public.businesses b
where c.business_id = b.id
  and b.slug in (select slug from (values
  ${slice}
) as listed(slug));`)
}

const chunks: string[] = []
const size = 400
for (let index = 0; index < values.length; index += size) {
  const slice = values.slice(index, index + size)
  chunks.push(`insert into public.business_classifications (
  business_id, category_slug, subcategory_slug, is_primary, evidence, confidence
)
select b.id, v.category_slug, v.subcategory_slug, v.is_primary, v.evidence, v.confidence
from (values
  ${slice.join(',\n  ')}
) as v(slug, category_slug, subcategory_slug, is_primary, evidence, confidence)
join public.businesses b on b.slug = v.slug
on conflict (business_id, category_slug, subcategory_slug) do update
set is_primary = excluded.is_primary,
    evidence = excluded.evidence,
    confidence = excluded.confidence;`)
}

const apply = `-- Classificação das empresas a partir do cadastro existente.
-- Idempotente. Não apaga category_id. Rode depois da migration da taxonomia.
-- Empresas sem evidência ficam de fora de propósito (veja sem-classificacao.csv).
begin;

${deletes.join('\n\n')}

${chunks.join('\n\n')}

commit;
`
writeFileSync('supabase/taxonomy/classificacoes.sql', apply)

const seedCategories = TAXONOMY.map(
  (category) =>
    `(${sqlText(category.slug)}, ${sqlText(category.name)}, ${TAXONOMY.indexOf(category) + 1}, ${sqlText(category.icon)}, ${category.featured}, ${category.optional})`,
).join(',\n  ')
const seedSubs = TAXONOMY.flatMap((category) =>
  category.subcategories.map(
    (sub, index) =>
      `(${sqlText(category.slug)}, ${sqlText(sub.slug)}, ${sqlText(sub.name)}, ${index + 1})`,
  ),
).join(',\n  ')

const migration = `-- Taxonomia do guia (20 categorias, 231 subcategorias).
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
  ${seedCategories}
on conflict (slug) do update
set name = excluded.name,
    sort = excluded.sort,
    icon = excluded.icon,
    featured = excluded.featured,
    optional = excluded.optional;

insert into public.taxonomy_subcategories (category_slug, slug, name, sort)
values
  ${seedSubs}
on conflict (category_slug, slug) do update
set name = excluded.name,
    sort = excluded.sort;

commit;
`
writeFileSync('supabase/migrations/20261208180000_taxonomy.sql', migration)

const top = [...unmatched.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40)
console.log(JSON.stringify({
  total: rows.length,
  classified: classified.length,
  unclassified: unclassified.length,
  perCategory: Object.fromEntries([...perCategory.entries()].sort((a, b) => b[1] - a[1])),
  topUnmatched: top.map(([name, count]) => `${count} ${name}`),
}, null, 2))
console.log('folded sample', fold('Pizzaria'))
