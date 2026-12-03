import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthProvider'
import { PageContent } from '@/components/PageContent'
import { ResourceState } from '@/components/Management'
import { AdminNewsDesk, type NewsWindow, type SourceCheck } from '@/components/news/AdminNewsDesk'
import { audit, useAction } from '@/lib/management'
import {
  deleteNews,
  invokeNews,
  loadAdminNews,
  saveNewsDraft,
  setNewsStatus,
} from '@/lib/news'

export function AdminNewsPage() {
  const { user } = useAuth()
  const action = useAction()
  const [window, setWindow] = useState<NewsWindow>('7d')
  const [checks, setChecks] = useState<SourceCheck[] | null>(null)
  const news = useQuery({ queryKey: ['admin-news'], queryFn: loadAdminNews })
  async function reload() {
    setChecks(null)
    await news.refetch()
  }
  return (
    <PageContent
      title="Notícias"
      description="Busque as principais notícias de Uberaba, revise o texto reescrito e publique só quando o texto estiver pronto."
    >
      <ResourceState
        resource={{
          loading: news.isPending,
          error: news.isError
            ? news.error instanceof Error
              ? news.error.message
              : 'Não foi possível carregar as notícias.'
            : '',
          reload: () => void news.refetch(),
          data: news.data,
        }}
      >
        <AdminNewsDesk
          articles={news.data ?? []}
          busy={action.busy}
          message={action.message}
          error={action.error}
          window={window}
          checks={checks}
          onWindow={setWindow}
          onCollect={() => {
            void action.run(async () => {
              const result = await invokeNews({ action: 'collect', window })
              const created = result.created?.length ?? 0
              const skipped = result.skipped?.length ?? 0
              if (created === 0 && skipped === 0 && result.message) {
                throw new Error(result.message)
              }
              await reload()
              actionMessage(result.message, created, skipped)
            }, 'Rascunhos atualizados. Nada foi publicado.')
          }}
          onSave={(id, fields) => {
            void action.run(async () => {
              await saveNewsDraft(id, fields)
              await reload()
            }, 'Rascunho salvo.')
          }}
          onRewrite={(id) => {
            void action.run(async () => {
              const result = await invokeNews({ action: 'rewrite', id })
              await reload()
              if (result.message) return
            }, 'Rascunho reescrito. Continua sem publicar.')
          }}
          onVerify={(id) => {
            void action.run(async () => {
              const result = await invokeNews({ action: 'verify', id })
              setChecks(result.checks ?? [])
            }, 'Fontes verificadas.')
          }}
          onPublish={(id) => {
            void action.run(async () => {
              await setNewsStatus(id, 'published')
              if (user) await audit(user.id, 'news_published', 'news_articles', id)
              await reload()
            }, 'Notícia publicada.')
          }}
          onReject={(id) => {
            void action.run(async () => {
              await setNewsStatus(id, 'rejected')
              if (user) await audit(user.id, 'news_rejected', 'news_articles', id)
              await reload()
            }, 'Rascunho recusado.')
          }}
          onDelete={(id) => {
            void action.run(async () => {
              await deleteNews(id)
              if (user) await audit(user.id, 'news_deleted', 'news_articles', id)
              await reload()
            }, 'Notícia excluída.')
          }}
        />
      </ResourceState>
    </PageContent>
  )
}

function actionMessage(message: string | undefined, created: number, skipped: number) {
  if (created > 0) return
  if (message) throw new Error(message)
  if (skipped > 0) throw new Error('Nenhum rascunho novo. As pautas encontradas já existiam ou foram recusadas.')
}
