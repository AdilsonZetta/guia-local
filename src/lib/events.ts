import { supabase } from '@/lib/supabase'
import type { CityEvent } from '@/lib/event-feed'

export type { CityEvent, EventFilterId } from '@/lib/event-feed'
export {
  EVENT_FILTERS,
  activeFilters,
  dayKey,
  endOfWeekKey,
  eventBucket,
  filterEvents,
  coverKey,
  formatBadge,
  formatDayHeading,
  formatEventTime,
  groupByDay,
  mapsUrl,
  priceLabel,
} from '@/lib/event-feed'

const COLUMNS =
  'id,slug,title,summary,description,starts_at,ends_at,show_time,venue_name,address,maps_query,price_label,is_free,category,tags,source_name,source_url'

export async function loadUpcomingEvents(now = new Date()): Promise<CityEvent[]> {
  const { data, error } = await supabase
    .from('events')
    .select(COLUMNS)
    .eq('status', 'published')
    .gte('ends_at', now.toISOString())
    .order('starts_at', { ascending: true })
  if (error) throw error
  return (data ?? []) as CityEvent[]
}

export async function loadEvent(slug: string, now = new Date()): Promise<CityEvent | null> {
  const { data, error } = await supabase
    .from('events')
    .select(COLUMNS)
    .eq('slug', slug)
    .eq('status', 'published')
    .gte('ends_at', now.toISOString())
    .maybeSingle()
  if (error) throw error
  return (data as CityEvent | null) ?? null
}
