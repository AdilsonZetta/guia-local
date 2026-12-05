import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { EventRow } from '@/components/events/EventRow'
import { EmptyState, LoadError } from '@/components/PageContent'
import {
  activeFilters,
  eventBucket,
  filterEvents,
  groupByDay,
  loadUpcomingEvents,
  type CityEvent,
  type EventFilterId,
} from '@/lib/events'
import { applySeo } from '@/lib/seo'

export function EventsPage() {
  const events = useQuery({
    queryKey: ['events', 'upcoming'],
    queryFn: () => loadUpcomingEvents(),
  })
  const [filter, setFilter] = useState<EventFilterId | null>(null)
  const [now] = useState(() => new Date())
  useEffect(() => {
    applySeo({
      title: 'Eventos em Uberaba',
      description: 'Agenda de eventos anunciados em Uberaba, com data, local e link da fonte.',
      url: window.location.href,
    })
  }, [])

  const rows = events.data ?? []
  const chips = activeFilters(rows)
  const visible = filterEvents(rows, chips.some((chip) => chip.id === filter) ? filter : null)
  const week = groupByDay(visible.filter((event) => eventBucket(event.starts_at, now) === 'week'))
  const later = groupByDay(visible.filter((event) => eventBucket(event.starts_at, now) === 'later'))

  return (
    <div className="app-page events-page">
      <header className="news-intro">
        <h1>Eventos</h1>
        <p>O que está anunciado em Uberaba. Cada ficha leva ao aviso original.</p>
      </header>
      {chips.length > 0 ? (
        <div className="event-filters" role="toolbar" aria-label="Filtrar eventos">
          <button
            type="button"
            className="event-chip"
            aria-pressed={filter === null}
            onClick={() => setFilter(null)}
          >
            Todos
          </button>
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              className="event-chip"
              aria-pressed={filter === chip.id}
              onClick={() => setFilter(chip.id)}
            >
              {chip.label}
            </button>
          ))}
        </div>
      ) : null}
      {events.isPending ? <p className="news-status">Carregando a agenda…</p> : null}
      {events.isError ? (
        <LoadError
          message={
            events.error instanceof Error ? events.error.message : 'Não foi possível carregar os eventos.'
          }
          retry={() => void events.refetch()}
        />
      ) : null}
      {events.data && visible.length === 0 ? (
        <EmptyState title="Nenhum evento neste filtro">
          A agenda mostra só o que ainda não passou. Troque o filtro ou volte em breve.
        </EmptyState>
      ) : null}
      <EventGroups title="Esta semana" groups={week} />
      <EventGroups title="Próximos" groups={later} />
    </div>
  )
}

function EventGroups({
  title,
  groups,
}: {
  title: string
  groups: { key: string; label: string; events: CityEvent[] }[]
}) {
  if (groups.length === 0) return null
  const headingId = title === 'Esta semana' ? 'events-week' : 'events-later'
  return (
    <section className="event-group" aria-labelledby={headingId}>
      <h2 id={headingId}>{title}</h2>
      {groups.map((group) => (
        <div key={group.key}>
          <h3>{group.label}</h3>
          <ul className="city-rows">
            {group.events.map((event) => (
              <li key={event.id}>
                <EventRow event={event} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
