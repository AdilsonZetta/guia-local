import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { EmptyState, LoadError } from '@/components/PageContent'
import { NewsStory } from '@/components/news/NewsStory'
import { loadPublishedArticle } from '@/lib/news'
import { applySeo } from '@/lib/seo'
import { SITE_NAME } from '@/lib/brand'

export function NewsArticlePage() {
  const { slug = '' } = useParams()
  const article = useQuery({
    queryKey: ['news', 'article', slug],
    queryFn: () => loadPublishedArticle(slug),
    enabled: slug.length > 0,
  })
  useEffect(() => {
    if (!article.data) return
    applySeo({
      title: `${article.data.title} | ${SITE_NAME}`,
      description: article.data.summary,
      url: window.location.href,
      type: 'article',
    })
  }, [article.data])
  return (
    <div className="app-page news-page">
      {article.isPending ? <p className="news-status">Carregando matéria…</p> : null}
      {article.isError ? (
        <LoadError
          message={
            article.error instanceof Error
              ? article.error.message
              : 'Não foi possível abrir a matéria.'
          }
          retry={() => void article.refetch()}
        />
      ) : null}
      {article.data === null ? (
        <EmptyState title="Esta matéria não está publicada">
          Ela pode ter sido recusada ou ainda estar em revisão.
        </EmptyState>
      ) : null}
      {article.data ? <NewsStory article={article.data} /> : null}
    </div>
  )
}
