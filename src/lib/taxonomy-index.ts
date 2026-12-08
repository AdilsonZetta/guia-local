import { useQuery } from '@tanstack/react-query'
import { classifyBusiness } from './taxonomy-classify.ts'
import { supabase } from './supabase.ts'

type ClassRow = {
  business_id: string
  category_slug: string
  subcategory_slug: string
  is_primary: boolean
}

type ScanRow = {
  id: string
  slug: string
  name: string
  google_category: string | null
  description: string | null
  categories: { slug: string } | { slug: string }[] | null
}

export type TaxonomyIndex = {
  source: 'banco' | 'cadastro'
  count(category: string, subcategory?: string | null): number
  idsFor(category: string, subcategory?: string | null): string[]
}

const PAGE = 1000

function missingTable(error: { code?: string; message?: string } | null) {
  if (!error) return false
  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    /could not find the table|schema cache|does not exist/i.test(error.message ?? '')
  )
}

function indexFromPairs(pairs: { id: string; category: string; sub: string }[], source: TaxonomyIndex['source']): TaxonomyIndex {
  const buckets = new Map<string, Map<string, string[]>>()
  for (const pair of pairs) {
    let bySub = buckets.get(pair.category)
    if (!bySub) {
      bySub = new Map()
      buckets.set(pair.category, bySub)
    }
    const list = bySub.get(pair.sub)
    if (list) {
      if (!list.includes(pair.id)) list.push(pair.id)
    } else {
      bySub.set(pair.sub, [pair.id])
    }
  }
  return {
    source,
    count(category, subcategory) {
      const bySub = buckets.get(category)
      if (!bySub) return 0
      if (subcategory) return bySub.get(subcategory)?.length ?? 0
      const seen = new Set<string>()
      for (const ids of bySub.values()) {
        for (const id of ids) seen.add(id)
      }
      return seen.size
    },
    idsFor(category, subcategory) {
      const bySub = buckets.get(category)
      if (!bySub) return []
      if (subcategory) return bySub.get(subcategory) ?? []
      const seen = new Set<string>()
      for (const ids of bySub.values()) {
        for (const id of ids) seen.add(id)
      }
      return [...seen]
    },
  }
}

async function loadClassifications(): Promise<ClassRow[] | null> {
  const rows: ClassRow[] = []
  for (let from = 0; from < 20000; from += PAGE) {
    const { data, error } = await supabase
      .from('business_classifications' as never)
      .select('business_id, category_slug, subcategory_slug, is_primary')
      .order('business_id', { ascending: true })
      .range(from, from + PAGE - 1)
    if (missingTable(error)) return null
    if (error) throw error
    const page = (data ?? []) as unknown as ClassRow[]
    rows.push(...page)
    if (page.length < PAGE) break
  }
  return rows
}

function oldSlugOf(categories: ScanRow['categories']) {
  if (!categories) return ''
  if (Array.isArray(categories)) return categories[0]?.slug ?? ''
  return categories.slug ?? ''
}

async function loadFromCadastro(): Promise<TaxonomyIndex> {
  const pairs: { id: string; category: string; sub: string }[] = []
  for (let from = 0; from < 20000; from += PAGE) {
    const { data, error } = await supabase
      .from('businesses')
      .select('id, slug, name, google_category, description, categories(slug)')
      .eq('status', 'active')
      .eq('is_paused', false)
      .order('id', { ascending: true })
      .range(from, from + PAGE - 1)
    if (error) throw error
    const page = (data ?? []) as unknown as ScanRow[]
    for (const row of page) {
      const result = classifyBusiness({
        slug: row.slug,
        name: row.name,
        googleCategory: row.google_category,
        description: row.description,
        oldSlug: oldSlugOf(row.categories),
      })
      for (const item of result.primary ? [result.primary, ...result.extras] : []) {
        pairs.push({ id: row.id, category: item.category, sub: item.subcategory })
      }
    }
    if (page.length < PAGE) break
  }
  return indexFromPairs(pairs, 'cadastro')
}

export async function loadTaxonomyIndex(): Promise<TaxonomyIndex> {
  const stored = await loadClassifications()
  if (stored && stored.length) {
    return indexFromPairs(
      stored.map((row) => ({
        id: row.business_id,
        category: row.category_slug,
        sub: row.subcategory_slug,
      })),
      'banco',
    )
  }
  return loadFromCadastro()
}

export function useTaxonomyIndex() {
  return useQuery({
    queryKey: ['taxonomy-index'],
    staleTime: 10 * 60_000,
    queryFn: loadTaxonomyIndex,
  })
}
