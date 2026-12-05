import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft } from 'lucide-react'
import { NewsStory } from '@/components/news/NewsStory'
import { formatBadge } from '@/lib/events'
import { formatNewsDate, loadPublishedArticle, loadPublishedNews, sourceCountLabel } from '@/lib/news'
import { StatusBlock } from './cards'

export function FixmateNews() {
  const news = useQuery({
    queryKey: ['news', 'published'],
    queryFn: loadPublishedNews,
  })

  return (
    <div className="fx-screen">
      <header className="fx-section-head">
        <h1 style={{ fontSize: '1.7rem', margin: 0 }}>Notícias</h1>
      </header>
      <p className="fx-lead">O que está acontecendo em Uberaba, depois da revisão da redação.</p>
      {news.isPending ? <div className="fx-skel" /> : null}
      {news.isError ? (
        <StatusBlock
          title="Não foi possível carregar as notícias."
          body={news.error instanceof Error ? news.error.message : undefined}
          onRetry={() => void news.refetch()}
        />
      ) : null}
      {news.data && news.data.length === 0 ? (
        <StatusBlock title="Nenhuma notícia publicada." />
      ) : null}
      <div className="fx-stack">
        {news.data?.map((article) => {
          const stamp = article.published_at || article.created_at
          const when = formatNewsDate(stamp)
          const badge = formatBadge(stamp)
          return (
            <Link key={article.id} to={`/preview/fixmate/noticias/${article.slug}`} className="fx-news">
              <time className="fx-date" dateTime={stamp}>
                <strong>{badge.day}</strong>
                <span>{badge.month}</span>
              </time>
              <div className="fx-card-copy">
                {article.category ? <span className="fx-pill">{article.category}</span> : null}
                <h2>{article.title}</h2>
                <p className="fx-clamp">{article.summary}</p>
                <p className="fx-event-meta">
                  {when ? `${when} · ` : ''}
                  {article.reading_minutes} min · {sourceCountLabel(article.sources.length)}
                </p>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function FixmateArticle() {
  const { slug = '' } = useParams()
  const article = useQuery({
    queryKey: ['news', 'article', slug],
    queryFn: () => loadPublishedArticle(slug),
    enabled: slug.length > 0,
  })

  return (
    <div className="fx-screen">
      <Link to="/preview/fixmate/noticias" className="fx-back-link">
        <ChevronLeft size={16} aria-hidden="true" /> Notícias
      </Link>
      {article.isPending ? <div className="fx-skel" /> : null}
      {article.isError ? (
        <StatusBlock
          title="Não foi possível abrir a notícia."
          body={article.error instanceof Error ? article.error.message : undefined}
          onRetry={() => void article.refetch()}
        />
      ) : null}
      {article.data === null ? <StatusBlock title="Esta notícia não está publicada." /> : null}
      {article.data ? <NewsStory article={article.data} back={false} /> : null}
    </div>
  )
}
