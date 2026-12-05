import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { EmptyState, LoadError } from '@/components/PageContent'
import { formatNewsDate, loadPublishedNews, sourceCountLabel } from '@/lib/news'
import { applySeo } from '@/lib/seo'

export function NewsListPage() {
  const news = useQuery({
    queryKey: ['news', 'published'],
    queryFn: loadPublishedNews,
  })
  useEffect(() => {
    applySeo({
      title: 'Notícia no Uixi',
      description: 'Notícias de Uberaba reescritas e publicadas depois da revisão.',
      url: window.location.href,
    })
  }, [])
  return (
    <div className="app-page news-page">
      <header className="news-intro">
        <h1>Notícia</h1>
        <p>O que está acontecendo em Uberaba, depois da revisão da redação.</p>
      </header>
      {news.isPending ? <p className="news-status">Carregando notícias…</p> : null}
      {news.isError ? (
        <LoadError
          message={news.error instanceof Error ? news.error.message : 'Não foi possível carregar as notícias.'}
          retry={() => void news.refetch()}
        />
      ) : null}
      {news.data && news.data.length === 0 ? (
        <EmptyState title="Nenhuma notícia publicada">
          Quando um administrador revisar um rascunho e clicar em publicar, a matéria aparece aqui.
        </EmptyState>
      ) : null}
      {news.data && news.data.length > 0 ? (
        <div className="news-feed">
          {news.data.map((article) => {
            const when = formatNewsDate(article.published_at || article.created_at)
            return (
              <Link key={article.id} to={`/noticia/${article.slug}`} className="news-item">
                {when ? <p className="news-date">{when}</p> : null}
                <h2>{article.title}</h2>
                <p className="news-summary">{article.summary}</p>
                <p className="news-meta">
                  <span>{article.reading_minutes} min de leitura</span>
                  <span>{sourceCountLabel(article.sources.length)}</span>
                </p>
              </Link>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
