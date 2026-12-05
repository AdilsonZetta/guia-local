import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatBadge, type CityEvent } from '@/lib/events'

export function EventRow({ event }: { event: CityEvent }) {
  const badge = formatBadge(event.starts_at)
  return (
    <Link to={`/eventos/${event.slug}`} className="city-row event-row">
      <span className="date-badge">
        <strong>{badge.day}</strong>
        <small>{badge.month.replace('.', '').slice(0, 3).toUpperCase()}</small>
      </span>
      <span className="city-row-copy">
        <strong>{event.title}</strong>
        <span>{event.venue_name}</span>
      </span>
      <ChevronRight aria-hidden="true" size={18} />
    </Link>
  )
}
