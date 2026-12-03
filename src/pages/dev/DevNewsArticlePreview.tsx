import { NewsStory } from '@/components/news/NewsStory'
import { EXAMPLE_NOTICE, exampleArticle } from '@/pages/dev/example-news'

export function DevNewsArticlePreview() {
  return (
    <div className="app-page news-page">
      <NewsStory article={exampleArticle} banner={<p className="news-banner">{EXAMPLE_NOTICE}</p>} />
    </div>
  )
}
