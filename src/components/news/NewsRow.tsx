import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { NewsThumb } from '@/components/news/NewsThumb'
import { formatNewsShort, type NewsListItem } from '@/lib/news'

export function NewsRow({ article, showCategory = false }: { article: NewsListItem; showCategory?: boolean }) {
  const stamp = article.published_at || article.created_at
  const when = stamp ? formatNewsShort(stamp) : ''
  const meta = showCategory && article.category ? [article.category, when].filter(Boolean).join(' · ') : when
  return (
    <Link to={`/noticia/${article.slug}`} className="city-row news-row">
      <NewsThumb category={article.category} />
      <span className="city-row-copy">
        <strong>{article.title}</strong>
        <span className="news-row-summary">{article.summary}</span>
        {meta ? <time dateTime={stamp}>{meta}</time> : null}
      </span>
      <ChevronRight aria-hidden="true" size={18} />
    </Link>
  )
}
