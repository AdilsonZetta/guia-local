import { supabase } from './supabase'

export const NEIGHBORHOOD_SHORTCUT_LIMIT = 8

export type NeighborhoodShortcut = {
  id: string
  name: string
  slug: string
  count: number
}

type CountEmbed = { count?: number | string | null }

function embeddedCount(value: unknown) {
  const row = Array.isArray(value) ? value[0] : value
  if (!row || typeof row !== 'object') return 0
  const count = Number((row as CountEmbed).count)
  return Number.isFinite(count) ? count : 0
}

export function businessCountLabel(count: number) {
  const formatted = count.toLocaleString('pt-BR')
  return count === 1 ? `${formatted} negócio` : `${formatted} negócios`
}

/**
 * Neighborhoods ranked by how many active businesses list them.
 * The aggregate stays on the server; business rows are not downloaded.
 */
export async function loadNeighborhoodShortcuts(
  limit = NEIGHBORHOOD_SHORTCUT_LIMIT,
): Promise<NeighborhoodShortcut[]> {
  const size = Math.min(Math.max(limit, 1), 24)
  const { data, error } = await supabase
    .from('neighborhoods')
    .select('id,name,slug,businesses!businesses_neighborhood_id_fkey(count)')
    .eq('active', true)
    .eq('businesses.status', 'active')
    .eq('businesses.is_paused', false)

  if (error) throw error

  return (data ?? [])
    .map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      count: embeddedCount(row.businesses),
    }))
    .filter((row) => row.count > 0 && row.slug && row.name)
    .sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'),
    )
    .slice(0, size)
}
