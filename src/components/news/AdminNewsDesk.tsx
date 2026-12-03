import { useState } from 'react'
import type { FormEvent } from 'react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Field, Input, Textarea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Notice } from '@/components/PageContent'
import { NewsStory } from '@/components/news/NewsStory'
import { formatNewsDate, type NewsArticle, type NewsStatus } from '@/lib/news'

const FILTERS: { id: NewsStatus; label: string }[] = [
  { id: 'draft', label: 'Rascunhos' },
  { id: 'published', label: 'Publicadas' },
  { id: 'rejected', label: 'Recusadas' },
]

const WINDOWS = [
  { id: '1d', label: 'Último dia' },
  { id: '7d', label: 'Últimos 7 dias' },
  { id: '30d', label: 'Últimos 30 dias' },
] as const

export type NewsWindow = (typeof WINDOWS)[number]['id']

export type SourceCheck = {
  url: string
  outlet: string
  ok: boolean
  status: number
}

const STATUS_LABEL: Record<NewsStatus, string> = {
  draft: 'Rascunho',
  published: 'Publicada',
  rejected: 'Recusada',
}

function DraftEditor({
  article,
  busy,
  onSave,
}: {
  article: NewsArticle
  busy: boolean
  onSave: (fields: { title: string; summary: string; body: string }) => void
}) {
  const [title, setTitle] = useState(article.title)
  const [summary, setSummary] = useState(article.summary)
  const [body, setBody] = useState(article.body)
  function submit(event: FormEvent) {
    event.preventDefault()
    onSave({ title, summary, body })
  }
  return (
    <form className="space-y-4" onSubmit={submit}>
      <Field label="Título">
        <Input aria-label="Título" value={title} maxLength={180} onChange={(event) => setTitle(event.target.value)} />
      </Field>
      <Field label="Resumo">
        <Textarea aria-label="Resumo" rows={3} maxLength={400} value={summary} onChange={(event) => setSummary(event.target.value)} />
      </Field>
      <Field label="Texto" hint="Pode usar ## e ### para os intertítulos.">
        <Textarea aria-label="Texto" rows={12} maxLength={12000} value={body} onChange={(event) => setBody(event.target.value)} />
      </Field>
      <Button type="submit" variant="outline" disabled={busy}>
        Salvar alterações
      </Button>
    </form>
  )
}

export function AdminNewsDesk({
  articles,
  notice,
  busy,
  message,
  error,
  window,
  checks,
  onWindow,
  onCollect,
  onSave,
  onRewrite,
  onVerify,
  onPublish,
  onReject,
  onDelete,
}: {
  articles: NewsArticle[]
  notice?: string
  busy: boolean
  message: string
  error: boolean
  window: NewsWindow
  checks: SourceCheck[] | null
  onWindow: (value: NewsWindow) => void
  onCollect: () => void
  onSave: (id: string, fields: { title: string; summary: string; body: string }) => void
  onRewrite: (id: string) => void
  onVerify: (id: string) => void
  onPublish: (id: string) => void
  onReject: (id: string) => void
  onDelete: (id: string) => void
}) {
  const [filter, setFilter] = useState<NewsStatus>('draft')
  const [selectedId, setSelectedId] = useState<string | null>(articles[0]?.id ?? null)
  const [confirm, setConfirm] = useState<'publish' | 'reject' | 'delete' | null>(null)
  const visible = articles.filter((article) => article.status === filter)
  const selected = visible.find((article) => article.id === selectedId) ?? visible[0] ?? null
  const counts = {
    draft: articles.filter((article) => article.status === 'draft').length,
    published: articles.filter((article) => article.status === 'published').length,
    rejected: articles.filter((article) => article.status === 'rejected').length,
  }
  return (
    <div className="space-y-5">
      {notice ? <div className="news-banner">{notice}</div> : null}
      {message ? <Notice error={error}>{message}</Notice> : null}
      <Card className="space-y-4 p-5">
        <h2 className="text-lg font-bold">Buscar notícias de Uberaba</h2>
        <p className="text-sm text-muted">
          A busca lê o Google Notícias, reescreve o texto para não ficar igual à fonte e guarda um rascunho. Nada vai ao ar até você publicar.
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Período">
            <select
              aria-label="Período"
              className="h-11 rounded-xl border border-line bg-white px-3 text-sm"
              value={window}
              onChange={(event) => onWindow(event.target.value as NewsWindow)}
            >
              {WINDOWS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
          <Button type="button" disabled={busy} onClick={onCollect}>
            {busy ? 'Buscando…' : 'Buscar e reescrever'}
          </Button>
        </div>
      </Card>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={filter === item.id ? 'btn-primary text-sm' : 'btn-outline text-sm'}
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
          >
            {item.label} ({counts[item.id]})
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <Card className="p-6">
          <h2 className="text-lg font-bold">
            {filter === 'draft' ? 'Nenhum rascunho' : `Nenhuma matéria ${STATUS_LABEL[filter].toLocaleLowerCase('pt-BR')}`}
          </h2>
          <p className="mt-2 text-muted">
            {filter === 'draft'
              ? 'Busque as notícias de Uberaba. O resultado entra aqui para você ler antes de publicar.'
              : 'Esta lista mostra só o que já passou por esta etapa.'}
          </p>
        </Card>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="space-y-3">
            {visible.map((article) => (
              <button
                key={article.id}
                type="button"
                className={`w-full rounded-xl border p-4 text-left ${selected?.id === article.id ? 'border-brand bg-brand-soft' : 'border-line bg-white'}`}
                onClick={() => setSelectedId(article.id)}
              >
                <span className="mb-2 flex flex-wrap gap-2">
                  <Badge tone={article.status === 'published' ? 'success' : article.status === 'rejected' ? 'danger' : 'warning'}>
                    {STATUS_LABEL[article.status]}
                  </Badge>
                  {article.generated_by_ai ? <Badge tone="brand">Gerado por IA</Badge> : null}
                </span>
                <strong className="block">{article.title}</strong>
                <span className="mt-1 block text-sm text-muted">
                  {formatNewsDate(article.published_at || article.created_at)}
                </span>
              </button>
            ))}
          </div>
          {selected ? (
            <Card className="space-y-5 p-5">
              <div className="flex flex-wrap gap-2">
                {selected.status !== 'published' ? (
                  <Button type="button" disabled={busy} onClick={() => onRewrite(selected.id)}>
                    Reescrever
                  </Button>
                ) : null}
                <Button type="button" variant="outline" disabled={busy} onClick={() => onVerify(selected.id)}>
                  Verificar fontes
                </Button>
                {selected.status !== 'published' ? (
                  <Button type="button" disabled={busy} onClick={() => setConfirm('publish')}>
                    Publicar
                  </Button>
                ) : null}
                {selected.status !== 'rejected' ? (
                  <Button type="button" variant="outline" disabled={busy} onClick={() => setConfirm('reject')}>
                    Recusar
                  </Button>
                ) : null}
                <Button type="button" variant="danger" disabled={busy} onClick={() => setConfirm('delete')}>
                  Excluir
                </Button>
              </div>
              <NewsStory article={selected} back={false} />
              {selected.sources.some((source) => source.excerpt) ? (
                <div className="space-y-3">
                  <h2 className="text-base font-bold">Trechos da fonte</h2>
                  <p className="text-sm text-muted">
                    Use estes trechos para conferir se o texto acima não é uma cópia.
                  </p>
                  {selected.sources.map((source) => (
                    <blockquote key={source.url} className="border-l-2 border-brand pl-3 text-sm text-muted">
                      {source.excerpt || 'A fonte não trouxe trecho.'}
                    </blockquote>
                  ))}
                </div>
              ) : null}
              {checks ? (
                <ul className="space-y-2 text-sm">
                  {checks.map((check) => (
                    <li key={check.url}>
                      {check.ok ? 'Fonte respondeu' : 'Fonte não respondeu'} — {check.outlet}
                    </li>
                  ))}
                </ul>
              ) : null}
              {selected.status === 'draft' ? (
                <DraftEditor
                  key={selected.id}
                  article={selected}
                  busy={busy}
                  onSave={(fields) => onSave(selected.id, fields)}
                />
              ) : null}
            </Card>
          ) : null}
        </div>
      )}
      {confirm && selected ? (
        <Modal
          title={
            confirm === 'publish'
              ? 'Publicar esta notícia?'
              : confirm === 'reject'
                ? 'Recusar este rascunho?'
                : 'Excluir esta notícia?'
          }
          onClose={() => {
            if (!busy) setConfirm(null)
          }}
        >
          <p className="text-muted">
            {confirm === 'publish'
              ? 'Ela passa a aparecer na seção Notícia. Até aqui ela era só um rascunho.'
              : confirm === 'reject'
                ? 'O texto sai da fila e não aparece no site.'
                : 'O registro some da administração e do site.'}
          </p>
          <div className="mt-5 flex gap-3">
            <Button
              type="button"
              variant={confirm === 'delete' ? 'danger' : 'primary'}
              disabled={busy}
              onClick={() => {
                if (confirm === 'publish') onPublish(selected.id)
                if (confirm === 'reject') onReject(selected.id)
                if (confirm === 'delete') onDelete(selected.id)
                setConfirm(null)
              }}
            >
              {confirm === 'publish' ? 'Publicar' : confirm === 'reject' ? 'Recusar' : 'Excluir'}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => setConfirm(null)}>
              Cancelar
            </Button>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
