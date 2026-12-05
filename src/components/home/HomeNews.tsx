import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { formatNewsDate, loadLatestNews, sourceCountLabel } from '@/lib/news'

export function HomeNews() {
  const news = useQuery({
    queryKey: ['news', 'home'],
    queryFn: () => loadLatestNews(3),
    staleTime: 2 * 60_000,
  })
  const articles = news.data ?? []
  if (articles.length === 0) return null

  return (
    <section aria-labelledby="home-news-title">
      <div className="app-section-head">
        <h2 id="home-news-title">Notícias</h2>
        <Link to="/noticia" className="app-section-link">
          Ver tudo
        </Link>
      </div>
      <ul className="home-news">
        {articles.map((article) => {
          const when = formatNewsDate(article.published_at || article.created_at)
          const stamp = article.published_at || article.created_at
          return (
            <li key={article.id}>
              <Link to={`/noticia/${article.slug}`}>
                <p className="home-news-kicker">
                  {article.category ? <span>{article.category}</span> : null}
                  {when ? <time dateTime={stamp}>{when}</time> : null}
                </p>
                <h3>{article.title}</h3>
                <p>{article.summary}</p>
                <p className="home-news-meta">
                  <span>{article.reading_minutes} min de leitura</span>
                  <span>{sourceCountLabel(article.sources.length)}</span>
                </p>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
