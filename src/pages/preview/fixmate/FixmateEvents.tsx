import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft } from 'lucide-react'
import {
  activeFilters,
  filterEvents,
  formatBadge,
  formatDayHeading,
  formatEventTime,
  groupByDay,
  loadEvent,
  loadUpcomingEvents,
  mapsUrl,
  priceLabel,
  type CityEvent,
  type EventFilterId,
} from '@/lib/events'
import { safeExternalUrl } from '@/lib/public-data'
import { StatusBlock } from './cards'
import { sharePage } from './share'

export function FixmateEvents() {
  const events = useQuery({
    queryKey: ['events', 'upcoming'],
    queryFn: () => loadUpcomingEvents(),
  })
  const [filter, setFilter] = useState<EventFilterId | null>(null)
  const rows = events.data ?? []
  const chips = activeFilters(rows)
  const selected = chips.some((chip) => chip.id === filter) ? filter : null
  const visible = filterEvents(rows, selected)
  const groups = groupByDay(visible)

  return (
    <div className="fx-screen">
      <header className="fx-section-head">
        <h1 style={{ fontSize: '1.7rem', margin: 0 }}>Eventos</h1>
      </header>
      <p className="fx-lead">O que está anunciado em Uberaba, com data, local e a fonte.</p>
      {chips.length > 0 ? (
        <div className="fx-filters" role="toolbar" aria-label="Filtrar eventos">
          <button type="button" className="fx-chip" aria-pressed={selected === null} onClick={() => setFilter(null)}>
            Todos
          </button>
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              className="fx-chip"
              aria-pressed={selected === chip.id}
              onClick={() => setFilter(chip.id)}
            >
              {chip.label}
            </button>
          ))}
        </div>
      ) : null}
      {events.isPending ? <div className="fx-skel" /> : null}
      {events.isError ? (
        <StatusBlock
          title="Não foi possível carregar a agenda."
          body={events.error instanceof Error ? events.error.message : undefined}
          onRetry={() => void events.refetch()}
        />
      ) : null}
      {events.data && visible.length === 0 ? (
        <StatusBlock title="Nenhum evento neste filtro." body="A agenda mostra só o que ainda não passou." />
      ) : null}
      {groups.map((group) => (
        <section key={group.key} aria-label={group.label}>
          <h2 className="fx-day">{group.label}</h2>
          <div className="fx-stack">
            {group.events.map((event) => (
              <EventRow key={event.id} event={event} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function EventRow({ event }: { event: CityEvent }) {
  const badge = formatBadge(event.starts_at)
  const when = event.show_time ? formatEventTime(event.starts_at) : 'Horário a confirmar'
  return (
    <Link to={`/preview/fixmate/eventos/${event.slug}`} className="fx-event">
      <span className="fx-date">
        <strong>{badge.day}</strong>
        <span>{badge.month}</span>
      </span>
      <div className="fx-card-copy">
        <span className="fx-pill">{event.category}</span>
        <h2>{event.title}</h2>
        <p className="fx-event-meta">
          {when} · {event.venue_name} · {priceLabel(event)}
        </p>
      </div>
    </Link>
  )
}

export function FixmateEvent() {
  const { slug = '' } = useParams()
  const [note, setNote] = useState('')
  const event = useQuery({
    queryKey: ['events', 'detail', slug],
    queryFn: () => loadEvent(slug),
    enabled: slug.length > 0,
  })
  const row = event.data

  return (
    <div className="fx-screen">
      <Link to="/preview/fixmate/eventos" className="fx-back-link">
        <ChevronLeft size={16} aria-hidden="true" /> Eventos
      </Link>
      {event.isPending ? <div className="fx-skel" /> : null}
      {event.isError ? (
        <StatusBlock
          title="Não foi possível abrir o evento."
          onRetry={() => void event.refetch()}
        />
      ) : null}
      {event.data === null ? <StatusBlock title="Este evento não está mais na agenda." /> : null}
      {row ? <EventBody event={row} note={note} onShare={(message) => setNote(message)} /> : null}
    </div>
  )
}

function EventBody({
  event,
  note,
  onShare,
}: {
  event: CityEvent
  note: string
  onShare: (message: string) => void
}) {
  const source = safeExternalUrl(event.source_url)
  const when = event.show_time ? formatEventTime(event.starts_at) : null
  return (
    <article>
      <p className="fx-kicker">{event.category}</p>
      <h1 style={{ fontSize: '1.7rem' }}>{event.title}</h1>
      <p className="fx-lead">
        {formatDayHeading(event.starts_at)}
        {when ? ` · ${when}` : ''}
      </p>
      <p>
        {event.venue_name}
        {event.address ? ` · ${event.address}` : ''}
      </p>
      <p>{event.summary}</p>
      {event.description && event.description !== event.summary ? <p>{event.description}</p> : null}
      <p className="fx-pill">{priceLabel(event)}</p>
      <div className="fx-stack" style={{ marginTop: 16 }}>
        <a className="fx-btn fx-btn-primary" href={mapsUrl(event.maps_query)} target="_blank" rel="noopener noreferrer">
          Como chegar
        </a>
        {source ? (
          <a className="fx-btn fx-btn-ghost" href={source} target="_blank" rel="noopener noreferrer">
            Fonte: {event.source_name}
          </a>
        ) : null}
        <button
          type="button"
          className="fx-btn fx-btn-ghost"
          onClick={() => void sharePage(event.title).then(onShare)}
        >
          Compartilhar
        </button>
      </div>
      {note ? <p className="fx-banner" role="status">{note}</p> : null}
    </article>
  )
}
