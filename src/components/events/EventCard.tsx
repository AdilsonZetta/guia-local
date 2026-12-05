import { Link } from 'react-router-dom'
import { coverKey, formatBadge, formatEventTime, priceLabel, type CityEvent } from '@/lib/events'

export function EventCard({ event }: { event: CityEvent }) {
  const badge = formatBadge(event.starts_at)
  const when = event.show_time ? formatEventTime(event.starts_at) : 'Horário a confirmar'
  return (
    <Link to={`/eventos/${event.slug}`} className="event-card">
      <span className={`event-cover event-cover-${coverKey(event.category)}`} aria-hidden="true">
        <span className="event-badge">
          <strong>{badge.day}</strong>
          {badge.month}
        </span>
        <span className="event-cover-label">{event.category}</span>
      </span>
      <span className="event-card-body">
        <span className="event-kicker">
          {when}
          <span aria-hidden="true"> · </span>
          {priceLabel(event)}
        </span>
        <strong className="event-card-title">{event.title}</strong>
        <span className="event-card-venue">{event.venue_name}</span>
      </span>
    </Link>
  )
}
