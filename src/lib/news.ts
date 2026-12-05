import { supabase } from '@/lib/supabase'
import type { Json, Tables } from '@/lib/database.types'

export type { NewsStatus } from '@/lib/database.types'
import type { NewsStatus } from '@/lib/database.types'

export type NewsSource = {
  title: string
  outlet: string
  url: string
  published_at: string | null
  excerpt: string
}

export type NewsArticle = Omit<Tables<'news_articles'>, 'sources'> & {
  sources: NewsSource[]
}

export type NewsListItem = Pick<
  NewsArticle,
  | 'id'
  | 'title'
  | 'slug'
  | 'summary'
  | 'reading_minutes'
  | 'sources'
  | 'published_at'
  | 'created_at'
  | 'category'
>

const LIST_COLUMNS =
  'id,title,slug,summary,reading_minutes,sources,published_at,created_at,category'

export function asSources(value: Json): NewsSource[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return []
    const row = item as Record<string, Json | undefined>
    if (typeof row.title !== 'string' || typeof row.url !== 'string') return []
    if (!/^https?:\/\//i.test(row.url)) return []
    return [
      {
        title: row.title,
        outlet: typeof row.outlet === 'string' && row.outlet ? row.outlet : 'Veículo',
        url: row.url,
        published_at: typeof row.published_at === 'string' ? row.published_at : null,
        excerpt: typeof row.excerpt === 'string' ? row.excerpt : '',
      },
    ]
  })
}

function mapArticle(row: Tables<'news_articles'>): NewsArticle {
  return { ...row, sources: asSources(row.sources) }
}

export function newsError(error: { message?: string } | null) {
  const message = error?.message ?? ''
  if (/schema cache|does not exist|news_articles|news_feed|PGRST205/i.test(message)) {
    return new Error(
      'A tabela de notícias ainda não existe neste projeto. A migração precisa ser aplicada no Supabase antes de usar a seção.',
    )
  }
  if (/repete um trecho da fonte/i.test(message)) {
    return new Error('O texto repete um trecho da fonte. Reescreva com palavras próprias.')
  }
  if (/administrador pode publicar/i.test(message)) {
    return new Error('Só um administrador pode publicar uma notícia.')
  }
  if (/rascunho/i.test(message)) return new Error(message)
  return new Error('Não foi possível concluir. Tente novamente.')
}

function mapNewsList(
  rows:
    | Pick<
        Tables<'news_feed'>,
        | 'id'
        | 'title'
        | 'slug'
        | 'summary'
        | 'reading_minutes'
        | 'sources'
        | 'published_at'
        | 'created_at'
        | 'category'
      >[]
    | null,
): NewsListItem[] {
  return (rows ?? []).map((row) => ({ ...row, sources: asSources(row.sources) }))
}

export async function loadPublishedNews(): Promise<NewsListItem[]> {
  const { data, error } = await supabase
    .from('news_feed')
    .select(LIST_COLUMNS)
    .order('published_at', { ascending: false })
  if (error) throw newsError(error)
  return mapNewsList(data)
}

export async function loadLatestNews(limit = 3): Promise<NewsListItem[]> {
  const size = Math.min(Math.max(limit, 1), 12)
  const { data, error } = await supabase
    .from('news_feed')
    .select(LIST_COLUMNS)
    .order('published_at', { ascending: false })
    .limit(size)
  if (error) throw newsError(error)
  return mapNewsList(data)
}

export async function loadPublishedArticle(slug: string): Promise<NewsArticle | null> {
  const { data, error } = await supabase
    .from('news_feed')
    .select('*')
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw newsError(error)
  if (!data) return null
  return {
    ...data,
    sources: asSources(data.sources),
    status: 'published',
    generated_by_ai: false,
    cluster_key: '',
    created_by: null,
    published_by: null,
    updated_at: data.created_at,
  }
}

export async function loadAdminNews(): Promise<NewsArticle[]> {
  const { data, error } = await supabase
    .from('news_articles')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw newsError(error)
  return (data ?? []).map(mapArticle)
}

export function formatNewsShort(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: 'short',
  }).formatToParts(date)
  const day = parts.find((part) => part.type === 'day')?.value ?? ''
  const month = (parts.find((part) => part.type === 'month')?.value ?? '').replace('.', '')
  return `${day} ${month}`
}

export function formatNewsDate(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function sourceCountLabel(count: number) {
  return count === 1 ? '1 fonte' : `${count} fontes`
}

export function readingMinutes(body: string) {
  const words = body.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.min(30, Math.round(words / 200) || 1))
}

export async function saveNewsDraft(
  id: string,
  fields: { title: string; summary: string; body: string },
) {
  const title = fields.title.trim()
  const summary = fields.summary.trim()
  const body = fields.body.trim()
  if (title.length < 8) throw new Error('O título precisa ter pelo menos 8 caracteres.')
  if (summary.length < 20) throw new Error('O resumo precisa ter pelo menos 20 caracteres.')
  if (body.length < 120) throw new Error('O texto precisa ter pelo menos 120 caracteres.')
  const { data, error } = await supabase
    .from('news_articles')
    .update({
      title,
      summary,
      body,
      reading_minutes: readingMinutes(body),
    })
    .eq('id', id)
    .eq('status', 'draft')
    .select('id')
    .maybeSingle()
  if (error) throw newsError(error)
  if (!data) throw new Error('Este rascunho não está mais aberto para edição.')
}

export async function setNewsStatus(id: string, status: NewsStatus) {
  const { data, error } = await supabase
    .from('news_articles')
    .update({ status })
    .eq('id', id)
    .select('id')
    .maybeSingle()
  if (error) throw newsError(error)
  if (!data) throw new Error('A notícia não foi atualizada.')
}

export async function deleteNews(id: string) {
  const { error } = await supabase.from('news_articles').delete().eq('id', id)
  if (error) throw newsError(error)
}

type InvokePayload = {
  error?: string
  secret?: string
  message?: string
  created?: { id: string; title: string; slug: string }[]
  skipped?: { title: string; reason: string }[]
  checks?: { url: string; outlet: string; ok: boolean; status: number }[]
  title?: string
}

async function payloadOf(
  error: { context?: { json?: () => Promise<unknown> } },
  data: unknown,
): Promise<InvokePayload | null> {
  if (data && typeof data === 'object') return data as InvokePayload
  try {
    if (!error.context?.json) return null
    return (await error.context.json()) as InvokePayload
  } catch {
    return null
  }
}

export async function invokeNews(body: Record<string, string>) {
  const { data, error } = await supabase.functions.invoke('news-drafts', { body })
  if (!error) return (data ?? {}) as InvokePayload
  const payload = await payloadOf(error, data)
  if (payload?.error === 'missing_secret') {
    throw new Error(
      `Falta o segredo ${payload.secret ?? 'OPENAI_API_KEY'} no projeto Supabase, na função news-drafts. Sem essa chave a busca não reescreve o texto.`,
    )
  }
  const raw = `${error.message} ${payload?.message ?? ''}`
  if (/404|not found|failed to send|function/i.test(raw) && !payload?.message) {
    throw new Error('A função news-drafts ainda não foi publicada no Supabase.')
  }
  if (/não existe|schema cache|migração/i.test(raw)) {
    throw new Error(
      'A tabela de notícias ainda não existe neste projeto. Aplique a migração no Supabase antes de buscar.',
    )
  }
  throw new Error(payload?.message || 'Não foi possível falar com a função de notícias.')
}
