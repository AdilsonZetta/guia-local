import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { EmptyState, LoadError } from '@/components/PageContent'
import {
  formatBadge,
  formatDayHeading,
  formatEventTime,
  loadEvent,
  mapsUrl,
  priceLabel,
} from '@/lib/events'
import { applySeo } from '@/lib/seo'
import { SITE_NAME } from '@/lib/brand'

export function EventDetailPage() {
  const { slug = '' } = useParams()
  const event = useQuery({
    queryKey: ['events', 'detail', slug],
    queryFn: () => loadEvent(slug),
    enabled: slug.length > 0,
  })
  const [shareNote, setShareNote] = useState('')

  useEffect(() => {
    if (!event.data) return
    applySeo({
      title: `${event.data.title} | ${SITE_NAME}`,
      description: event.data.summary,
      url: window.location.href,
    })
  }, [event.data])

  async function share(title: string) {
    const url = window.location.href
    setShareNote('')
    if (navigator.share) {
      try {
        await navigator.share({ title, url })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setShareNote('Link copiado.')
    } catch {
      setShareNote('Não foi possível copiar o link.')
    }
  }

  const row = event.data
  return (
    <div className="app-page events-page">
      {event.isPending ? <p className="news-status">Carregando o evento…</p> : null}
      {event.isError ? (
        <LoadError
          message={event.error instanceof Error ? event.error.message : 'Não foi possível abrir o evento.'}
          retry={() => void event.refetch()}
        />
      ) : null}
      {event.data === null ? (
        <EmptyState title="Este evento não está mais na agenda">
          <Link to="/eventos">Voltar para os eventos</Link>
        </EmptyState>
      ) : null}
      {row ? (
        <article className="event-detail">
          <Link className="news-back" to="/eventos">
            Eventos
          </Link>
          <span className="date-badge">
            <strong>{formatBadge(row.starts_at).day}</strong>
            <small>{formatBadge(row.starts_at).month.replace('.', '').slice(0, 3).toUpperCase()}</small>
          </span>
          <p className="news-date">
            {formatDayHeading(row.starts_at)}
            {row.show_time ? ` · ${formatEventTime(row.starts_at)}` : ''}
          </p>
          <h1>{row.title}</h1>
          <p className="news-standfirst">{row.summary}</p>
          <p className="event-facts">
            <span>{row.venue_name}</span>
            {row.address ? <span>{row.address}</span> : null}
            <span>{priceLabel(row)}</span>
          </p>
          <div className="event-actions">
            <a className="event-action" href={row.source_url} target="_blank" rel="noopener noreferrer">
              Ver anúncio oficial
            </a>
            <a className="event-action" href={mapsUrl(row.maps_query)} target="_blank" rel="noopener noreferrer">
              Como chegar
            </a>
            <button type="button" className="event-action" onClick={() => void share(row.title)}>
              Compartilhar
            </button>
          </div>
          {shareNote ? <p className="event-share-note">{shareNote}</p> : null}
          {row.description.split('\n\n').map((paragraph) => (
            <p key={paragraph} className="event-copy">
              {paragraph}
            </p>
          ))}
          <p className="news-credit">
            Fonte: <a href={row.source_url}>{row.source_name}</a>
          </p>
        </article>
      ) : null}
    </div>
  )
}
