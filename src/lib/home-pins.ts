import { supabase } from './supabase'
import type { ListedBusiness } from './business-search'

export async function loadHomePins(): Promise<ListedBusiness[]> {
  const { data, error } = await supabase
    .from('businesses')
    .select('*')
    .eq('status', 'active')
    .eq('is_paused', false)
    .not('home_pin', 'is', null)
    .order('home_pin', { ascending: true })
  if (error) throw error
  const rows = data ?? []
  if (!rows.length) return []
  const categoryIds = [
    ...new Set(rows.map((row) => row.category_id).filter((id): id is string => Boolean(id))),
  ]
  const neighborhoodIds = [
    ...new Set(rows.map((row) => row.neighborhood_id).filter((id): id is string => Boolean(id))),
  ]
  const [categories, neighborhoods, stats] = await Promise.all([
    categoryIds.length
      ? supabase.from('categories').select('id,name,slug,icon').in('id', categoryIds)
      : Promise.resolve({ data: [], error: null }),
    neighborhoodIds.length
      ? supabase.from('neighborhoods').select('id,name,slug').in('id', neighborhoodIds)
      : Promise.resolve({ data: [], error: null }),
    supabase
      .from('business_stats')
      .select('*')
      .in(
        'business_id',
        rows.map((row) => row.id),
      ),
  ])
  if (categories.error) throw categories.error
  if (neighborhoods.error) throw neighborhoods.error
  if (stats.error) throw stats.error
  return rows.map((row) => ({
    ...row,
    categories: categories.data?.find((item) => item.id === row.category_id) ?? null,
    neighborhoods: neighborhoods.data?.find((item) => item.id === row.neighborhood_id) ?? null,
    business_stats: stats.data?.find((item) => item.business_id === row.id) ?? null,
  }))
}
