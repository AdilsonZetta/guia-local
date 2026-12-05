import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { EventRow } from '@/components/events/EventRow'
import { loadUpcomingEvents } from '@/lib/events'

export function HomeEvents() {
  const events = useQuery({
    queryKey: ['events', 'home'],
    queryFn: () => loadUpcomingEvents(),
    staleTime: 2 * 60_000,
  })
  const upcoming = (events.data ?? []).slice(0, 2)
  if (upcoming.length === 0) return null

  return (
    <section aria-labelledby="home-events-title">
      <div className="app-section-head">
        <h2 id="home-events-title">Agenda da cidade</h2>
        <Link to="/eventos" className="app-section-link">
          Ver agenda
        </Link>
      </div>
      <ul className="city-rows">
        {upcoming.map((event) => (
          <li key={event.id}>
            <EventRow event={event} />
          </li>
        ))}
      </ul>
    </section>
  )
}
