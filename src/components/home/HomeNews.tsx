import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { NewsThumb } from '@/components/news/NewsThumb'
import { formatNewsShort, loadLatestNews } from '@/lib/news'

export function HomeNews() {
  const news = useQuery({
    queryKey: ['news', 'home'],
    queryFn: () => loadLatestNews(2),
    staleTime: 2 * 60_000,
  })
  const articles = news.data ?? []
  if (articles.length === 0) return null

  return (
    <section aria-labelledby="home-news-title">
      <div className="app-section-head">
        <h2 id="home-news-title">Notícias de Uberaba</h2>
        <Link to="/noticia" className="app-section-link">
          Ver notícias
        </Link>
      </div>
      <ul className="city-rows">
        {articles.map((article) => {
          const stamp = article.published_at || article.created_at
          return (
            <li key={article.id}>
              <Link to={`/noticia/${article.slug}`} className="city-row">
                <NewsThumb category={article.category} />
                <span className="city-row-copy">
                  <strong>{article.title}</strong>
                  {stamp ? <time dateTime={stamp}>{formatNewsShort(stamp)}</time> : null}
                </span>
                <ChevronRight aria-hidden="true" size={18} />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
