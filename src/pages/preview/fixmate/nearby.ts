import { useQuery } from '@tanstack/react-query'
import { mapsUrl } from '@/lib/events'
import { safeExternalUrl } from '@/lib/public-data'
import { supabase } from '@/lib/supabase'

/** Historic center, Praça Rui Barbosa. Used only when the device location is off. */
export const CENTER_UBERABA = { lat: -19.7478, lng: -47.9317 }

const BOX = 0.045

export function kmBetween(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const toRad = (value: number) => (value * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function formatKm(km: number) {
  if (!Number.isFinite(km) || km < 0) return ''
  if (km < 1) {
    const meters = Math.max(10, Math.round((km * 1000) / 10) * 10)
    return `${meters.toLocaleString('pt-BR')} m`
  }
  const digits = km < 10 ? 1 : 0
  return `${km.toLocaleString('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })} km`
}

export function dayPart(now: Date) {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      hour: 'numeric',
      hourCycle: 'h23',
    }).format(now),
  )
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

export function businessDirections(input: {
  name: string
  address?: string | null
  latitude?: number | null
  longitude?: number | null
  google_maps_url?: string | null
  city?: string | null
}) {
  const stored = input.google_maps_url ? safeExternalUrl(input.google_maps_url) : null
  if (stored) return stored
  if (input.latitude != null && input.longitude != null) {
    return mapsUrl(`${input.latitude},${input.longitude}`)
  }
  const query = [input.address, input.name, input.city || 'Uberaba']
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(', ')
  return mapsUrl(query)
}

type NearbyBase = {
  id: string
  name: string
  slug: string
  category_id: string | null
  neighborhood_id: string | null
  cover_url: string | null
  logo_url: string | null
  latitude: number | null
  longitude: number | null
  google_rating: number | null
  google_review_count: number | null
  address: string | null
  owner_verified: boolean
  contact_verified: boolean
}

export type NearbyBusiness = NearbyBase & {
  km: number
  categories: { id: string; name: string; slug: string; icon: string } | null
  neighborhoods: { id: string; name: string; slug: string } | null
  business_stats: {
    business_id: string | null
    avg_rating: number | null
    review_count: number | null
    awaiting_reply_count: number | null
  } | null
}

export async function loadNearbyBusinesses(origin: {
  lat: number
  lng: number
}): Promise<NearbyBusiness[]> {
  const { data, error } = await supabase
    .from('businesses')
    .select(
      'id,name,slug,category_id,neighborhood_id,cover_url,logo_url,latitude,longitude,google_rating,google_review_count,address,owner_verified,contact_verified',
    )
    .eq('status', 'active')
    .eq('is_paused', false)
    .gte('latitude', origin.lat - BOX)
    .lte('latitude', origin.lat + BOX)
    .gte('longitude', origin.lng - BOX)
    .lte('longitude', origin.lng + BOX)
    .limit(48)
  if (error) throw error
  const rows = (data ?? []).filter(
    (row): row is NearbyBase & { latitude: number; longitude: number } =>
      row.latitude != null && row.longitude != null,
  )
  if (!rows.length) return []
  const categoryIds = [
    ...new Set(rows.map((row) => row.category_id).filter((id): id is string => Boolean(id))),
  ]
  const neighborhoodIds = [
    ...new Set(
      rows.map((row) => row.neighborhood_id).filter((id): id is string => Boolean(id)),
    ),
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
  return rows
    .map((row) => ({
      ...row,
      km: kmBetween(origin, { lat: row.latitude, lng: row.longitude }),
      categories: categories.data?.find((item) => item.id === row.category_id) ?? null,
      neighborhoods:
        neighborhoods.data?.find((item) => item.id === row.neighborhood_id) ?? null,
      business_stats: stats.data?.find((item) => item.business_id === row.id) ?? null,
    }))
    .sort((a, b) => a.km - b.km)
    .slice(0, 8)
}

export function useCityName() {
  return useQuery({
    queryKey: ['site-city'],
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('city_name')
        .eq('id', 1)
        .maybeSingle()
      if (error) throw error
      return data?.city_name || 'Uberaba'
    },
  })
}
