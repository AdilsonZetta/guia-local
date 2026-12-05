import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { EmptyState, LoadError } from '@/components/PageContent'
import { ChevronRight } from 'lucide-react'
import { NewsThumb } from '@/components/news/NewsThumb'
import { formatNewsShort, loadPublishedNews } from '@/lib/news'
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
        <h1>Notícias</h1>
        <p>O que está acontecendo em Uberaba, em textos curtos para ler em menos de um minuto.</p>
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
        <ul className="city-rows news-feed">
          {news.data.map((article) => {
            const stamp = article.published_at || article.created_at
            return (
              <li key={article.id}>
                <Link to={`/noticia/${article.slug}`} className="city-row">
                  <NewsThumb category={article.category} />
                  <span className="city-row-copy">
                    <strong>{article.title}</strong>
                    <span>
                      {article.category ? `${article.category} · ` : ''}
                      {stamp ? formatNewsShort(stamp) : ''}
                      {` · ${article.reading_minutes} min`}
                    </span>
                  </span>
                  <ChevronRight aria-hidden="true" size={18} />
                </Link>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
