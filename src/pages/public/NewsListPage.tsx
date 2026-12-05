import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { EmptyState, LoadError } from '@/components/PageContent'
import { NewsRow } from '@/components/news/NewsRow'
import { groupNewsByCategory, newsCategories } from '@/lib/news-groups'
import { loadPublishedNews } from '@/lib/news'
import { applySeo } from '@/lib/seo'

export function NewsListPage() {
  const news = useQuery({
    queryKey: ['news', 'published'],
    queryFn: loadPublishedNews,
  })
  const [category, setCategory] = useState<string | null>(null)
  useEffect(() => {
    applySeo({
      title: 'Notícias de Uberaba',
      description: 'Notícias de Uberaba reescritas e publicadas depois da revisão.',
      url: window.location.href,
    })
  }, [])

  const rows = news.data ?? []
  const categories = newsCategories(rows)
  const selected = categories.includes(category ?? '') ? category : null
  const visible = selected ? rows.filter((article) => article.category === selected) : rows
  const groups = selected ? [] : groupNewsByCategory(visible)

  return (
    <div className="app-page news-page">
      <header className="news-intro">
        <h1>Notícias</h1>
        <p>O que está acontecendo em Uberaba, em textos curtos para ler em menos de um minuto.</p>
      </header>
      {categories.length > 0 ? (
        <div className="event-filters" role="toolbar" aria-label="Filtrar notícias por tipo">
          <button
            type="button"
            className="event-chip"
            aria-pressed={selected === null}
            onClick={() => setCategory(null)}
          >
            Todas
          </button>
          {categories.map((name) => (
            <button
              key={name}
              type="button"
              className="event-chip"
              aria-pressed={selected === name}
              onClick={() => setCategory(name)}
            >
              {name}
            </button>
          ))}
        </div>
      ) : null}
      {news.isPending ? <p className="news-status">Carregando notícias…</p> : null}
      {news.isError ? (
        <LoadError
          message={news.error instanceof Error ? news.error.message : 'Não foi possível carregar as notícias.'}
          retry={() => void news.refetch()}
        />
      ) : null}
      {news.data && visible.length === 0 ? (
        <EmptyState title="Nenhuma notícia publicada">
          Quando um administrador revisar um rascunho e clicar em publicar, a matéria aparece aqui.
        </EmptyState>
      ) : null}
      {selected ? (
        <ul className="city-rows news-feed">
          {visible.map((article) => (
            <li key={article.id}>
              <NewsRow article={article} />
            </li>
          ))}
        </ul>
      ) : (
        groups.map((group) => (
          <section key={group.category} className="news-group" aria-labelledby={`news-${group.category}`}>
            <h2 id={`news-${group.category}`}>{group.category}</h2>
            <ul className="city-rows news-feed">
              {group.articles.map((article) => (
                <li key={article.id}>
                  <NewsRow article={article} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}
