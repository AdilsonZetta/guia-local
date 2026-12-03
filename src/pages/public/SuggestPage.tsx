import { PageContent } from '@/components/PageContent'
import { SuggestionContent } from '@/components/SuggestionContent'
export function SuggestPage() {
  return (
    <PageContent
      className="app-screen"
      title="Indicar empresa"
      description="Conhece um negócio que merece estar aqui? Envie a indicação."
    >
      <SuggestionContent />
    </PageContent>
  )
}
