import { useState } from 'react'
import { PageContent } from '@/components/PageContent'
import { AdminNewsDesk, type NewsWindow } from '@/components/news/AdminNewsDesk'
import { EXAMPLE_NOTICE, exampleArticle } from '@/pages/dev/example-news'

export function DevAdminNewsPreview() {
  const [window, setWindow] = useState<NewsWindow>('7d')
  const [message, setMessage] = useState('')
  const note = () => setMessage('Exemplo visual. Nada foi gravado nem publicado.')
  return (
    <PageContent
      title="Notícias"
      description="Busque as principais notícias de Uberaba, revise o texto reescrito e publique só quando o texto estiver pronto."
    >
      <AdminNewsDesk
        articles={[exampleArticle]}
        notice={EXAMPLE_NOTICE}
        busy={false}
        message={message}
        error={false}
        window={window}
        checks={null}
        onWindow={setWindow}
        onCollect={note}
        onSave={note}
        onRewrite={note}
        onVerify={note}
        onPublish={note}
        onReject={note}
        onDelete={note}
      />
    </PageContent>
  )
}
