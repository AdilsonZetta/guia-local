import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { NewsListen } from '@/components/news/NewsListen'
import { formatNewsDate, sourceCountLabel, type NewsArticle, type NewsSource } from '@/lib/news'

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g)
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={index}>{part.slice(2, -2)}</strong>
    }
    const link = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(part)
    if (link) {
      return (
        <a key={index} href={link[2]} rel="noopener noreferrer" target="_blank">
          {link[1]}
        </a>
      )
    }
    return part
  })
}

function NewsBody({ markdown }: { markdown: string }) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let list: string[] | null = null
  const flush = () => {
    if (!list) return
    const items = list
    blocks.push(
      <ul key={`list-${blocks.length}`}>
        {items.map((item) => (
          <li key={item}>{renderInline(item)}</li>
        ))}
      </ul>,
    )
    list = null
  }
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) {
      flush()
      continue
    }
    if (trimmed.startsWith('### ')) {
      flush()
      blocks.push(<h3 key={`h-${blocks.length}`}>{renderInline(trimmed.slice(4))}</h3>)
      continue
    }
    if (trimmed.startsWith('## ')) {
      flush()
      blocks.push(<h2 key={`h-${blocks.length}`}>{renderInline(trimmed.slice(3))}</h2>)
      continue
    }
    if (trimmed.startsWith('- ')) {
      list ??= []
      list.push(trimmed.slice(2))
      continue
    }
    flush()
    blocks.push(<p key={`p-${blocks.length}`}>{renderInline(trimmed)}</p>)
  }
  flush()
  return <div className="news-body">{blocks}</div>
}

export function NewsSources({ sources }: { sources: NewsSource[] }) {
  if (sources.length === 0) return null
  return (
    <section className="news-sources-block">
      <h2>Fontes</h2>
      <ul className="news-sources">
        {sources.map((source) => (
          <li key={source.url}>
            <a href={source.url} rel="noopener noreferrer" target="_blank">
              {source.title}
            </a>
            <span>{source.outlet}</span>
            {source.published_at ? <span>{formatNewsDate(source.published_at)}</span> : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

export function NewsStory({
  article,
  banner,
  back = true,
}: {
  article: Pick<
    NewsArticle,
    'title' | 'summary' | 'body' | 'reading_minutes' | 'sources' | 'published_at' | 'created_at'
  > & { category?: string }
  banner?: ReactNode
  back?: boolean
}) {
  const when = formatNewsDate(article.published_at || article.created_at)
  return (
    <article className="news-article">
      {banner}
      {back ? (
        <Link className="news-back" to="/noticia">
          Notícia
        </Link>
      ) : null}
      {article.category ? <p className="news-chip">{article.category}</p> : null}
      {when ? <p className="news-date">{when}</p> : null}
      <h1>{article.title}</h1>
      <p className="news-standfirst">{article.summary}</p>
      <p className="news-meta">
        <span>{article.reading_minutes} min de leitura</span>
        <span>{sourceCountLabel(article.sources.length)}</span>
      </p>
      <NewsListen title={article.title} summary={article.summary} body={article.body} />
      {article.sources[0] ? (
        <p className="news-credit">
          Fonte: <a href={article.sources[0].url}>{article.sources[0].outlet}</a>
        </p>
      ) : null}
      <NewsBody markdown={article.body} />
      <NewsSources sources={article.sources} />
    </article>
  )
}
