export type CityEvent = {
  id: string
  slug: string
  title: string
  summary: string
  description: string
  starts_at: string
  ends_at: string
  show_time: boolean
  venue_name: string
  address: string | null
  maps_query: string
  price_label: string | null
  is_free: boolean
  category: string
  tags: string[]
  source_name: string
  source_url: string
}

export function coverKey(category: string) {
  const key = category
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
  if (key.includes('natal')) return 'natal'
  if (key.includes('show')) return 'show'
  if (key.includes('familia') || key.includes('danca')) return 'familia'
  if (key.includes('saude')) return 'saude'
  return 'cidade'
}

export const EVENT_FILTERS = [
  { id: 'gratis', label: 'Grátis', match: (event: CityEvent) => event.is_free },
  { id: 'shows', label: 'Shows', match: (event: CityEvent) => event.tags.includes('show') },
  { id: 'natal', label: 'Natal', match: (event: CityEvent) => event.tags.includes('natal') },
  { id: 'familia', label: 'Família', match: (event: CityEvent) => event.tags.includes('familia') },
] as const

export type EventFilterId = (typeof EVENT_FILTERS)[number]['id']

const SAO_PAULO = 'America/Sao_Paulo'

export function dayKey(value: Date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: SAO_PAULO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(value)
}

function weekdayIndex(value: Date) {
  const name = new Intl.DateTimeFormat('en-US', {
    timeZone: SAO_PAULO,
    weekday: 'short',
  }).format(value)
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(name)
}

export function endOfWeekKey(now: Date) {
  const today = dayKey(now)
  const [year, month, day] = today.split('-').map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day))
  const untilSunday = (7 - weekdayIndex(now)) % 7
  utc.setUTCDate(utc.getUTCDate() + untilSunday)
  return utc.toISOString().slice(0, 10)
}

export function eventBucket(startsAt: string, now: Date): 'week' | 'later' {
  return dayKey(new Date(startsAt)) <= endOfWeekKey(now) ? 'week' : 'later'
}

export function filterEvents(events: CityEvent[], filter: EventFilterId | null) {
  if (!filter) return events
  const chip = EVENT_FILTERS.find((item) => item.id === filter)
  return chip ? events.filter(chip.match) : events
}

export function activeFilters(events: CityEvent[]) {
  return EVENT_FILTERS.filter((chip) => events.some(chip.match))
}

export function groupByDay(events: CityEvent[]) {
  const groups: { key: string; label: string; events: CityEvent[] }[] = []
  for (const event of events) {
    const key = dayKey(new Date(event.starts_at))
    const current = groups.find((group) => group.key === key)
    if (current) current.events.push(event)
    else groups.push({ key, label: formatDayHeading(event.starts_at), events: [event] })
  }
  return groups
}

export function formatDayHeading(value: string) {
  const label = new Intl.DateTimeFormat('pt-BR', {
    timeZone: SAO_PAULO,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(value))
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function formatEventTime(value: string) {
  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: SAO_PAULO,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value))
  const hour = parts.find((part) => part.type === 'hour')?.value ?? ''
  const minute = parts.find((part) => part.type === 'minute')?.value ?? '00'
  return minute === '00' ? `${hour}h` : `${hour}h${minute}`
}

export function formatBadge(value: string) {
  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: SAO_PAULO,
    day: '2-digit',
    month: 'short',
  }).formatToParts(new Date(value))
  const day = parts.find((part) => part.type === 'day')?.value ?? ''
  const month = (parts.find((part) => part.type === 'month')?.value ?? '').replace('.', '')
  return { day, month }
}

export function priceLabel(event: Pick<CityEvent, 'is_free' | 'price_label'>) {
  if (event.is_free) return 'Grátis'
  return event.price_label || 'Consulte o anúncio'
}

export function mapsUrl(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}
