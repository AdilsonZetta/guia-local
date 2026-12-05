import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { HomeSwipe } from '@/components/home/HomeSwipe'
import { EventCard } from '@/components/events/EventCard'
import { loadUpcomingEvents } from '@/lib/events'

export function HomeEvents() {
  const events = useQuery({
    queryKey: ['events', 'home'],
    queryFn: () => loadUpcomingEvents(),
    staleTime: 2 * 60_000,
  })
  const upcoming = (events.data ?? []).slice(0, 8)
  if (upcoming.length === 0) return null

  return (
    <section aria-labelledby="home-events-title">
      <div className="app-section-head">
        <h2 id="home-events-title">Eventos</h2>
        <Link to="/eventos" className="app-section-link">
          Ver agenda
        </Link>
      </div>
      <HomeSwipe label="Próximos eventos" canLoadMore={false} onNearEnd={() => {}} itemCount={upcoming.length}>
        {upcoming.map((event) => (
          <li key={event.id} className="event-rail-item">
            <EventCard event={event} />
          </li>
        ))}
      </HomeSwipe>
    </section>
  )
}
