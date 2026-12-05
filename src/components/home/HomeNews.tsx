import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { NewsRow } from '@/components/news/NewsRow'
import { loadLatestNews } from '@/lib/news'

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
        {articles.map((article) => (
          <li key={article.id}>
            <NewsRow article={article} showCategory />
          </li>
        ))}
      </ul>
    </section>
  )
}
