// Busca o RSS do Google Notícias sobre Uberaba, pede um texto original e grava rascunho.
// Não publica. Publicar é uma ação do administrador no banco, com trava no trigger.
// Segredo obrigatório, configurado no Supabase (não no GitHub Pages): OPENAI_API_KEY
// Opcional: OPENAI_MODEL (padrão gpt-4.1-mini)
// Não alterar a função nf2-sefin.
//
// Publicar esta função, quando o Adilson aprovar:
//   supabase functions deploy news-drafts --project-ref fraudueurdkqjzcqagkv
//   supabase secrets set OPENAI_API_KEY=... --project-ref fraudueurdkqjzcqagkv

import {
  WRITING_RULES,
  clusterNews,
  copiesSource,
  parseRss,
  readingMinutes,
  slugify,
  unsupportedNumbers,
  type RssItem,
} from './text.ts'

const WINDOWS = {
  '1d': 'when:1d',
  '7d': 'when:7d',
  '30d': 'when:30d',
} as const

type WindowKey = keyof typeof WINDOWS
type Source = {
  title: string
  outlet: string
  url: string
  published_at: string | null
  excerpt: string
}
type Draft = {
  title: string
  summary: string
  body: string
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })

function rssUrl(query: string) {
  return `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`
}

async function readRss(query: string) {
  const response = await fetch(rssUrl(query), {
    headers: {
      Accept: 'application/rss+xml, application/xml, text/xml',
      'User-Agent': 'UixiNews/1.0 (Uberaba; +https://uixi.com.br)',
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(12000),
  })
  if (!response.ok) throw new Error('O Google Notícias não respondeu.')
  return parseRss(await response.text())
}

function project() {
  const url = Deno.env.get('SUPABASE_URL')
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const anon = Deno.env.get('SUPABASE_ANON_KEY')
  if (!url || !service || !anon) throw new Error('Projeto Supabase incompleto.')
  return { url, service, anon }
}

async function rest(
  path: string,
  init: RequestInit & { prefer?: string } = {},
) {
  const { url, service } = project()
  const headers = new Headers(init.headers)
  headers.set('apikey', service)
  headers.set('Authorization', `Bearer ${service}`)
  headers.set('Content-Type', 'application/json')
  if (init.prefer) headers.set('Prefer', init.prefer)
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers,
    signal: AbortSignal.timeout(12000),
  })
  const text = await response.text()
  const data = text ? JSON.parse(text) : null
  if (!response.ok) {
    const message = data?.message || data?.error || 'Falha ao gravar a notícia.'
    throw new Error(typeof message === 'string' ? message : 'Falha ao gravar a notícia.')
  }
  return data
}

async function requireAdmin(req: Request) {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  if (!token) return json({ message: 'Entre como administrador para buscar notícias.' }, 401)
  const { url, anon } = project()
  const userResponse = await fetch(`${url}/auth/v1/user`, {
    headers: { Authorization: `Bearer ${token}`, apikey: anon },
    signal: AbortSignal.timeout(8000),
  })
  if (!userResponse.ok) return json({ message: 'Sessão inválida. Entre de novo.' }, 401)
  const user = await userResponse.json()
  if (typeof user?.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(user.id)) {
    return json({ message: 'Sessão inválida. Entre de novo.' }, 401)
  }
  const profiles = await rest(
    `profiles?id=eq.${user.id}&select=role,status`,
    { method: 'GET' },
  )
  const profile = Array.isArray(profiles) ? profiles[0] : null
  if (profile?.role !== 'admin' || profile?.status !== 'active') {
    return json({ message: 'Só um administrador pode buscar e reescrever notícias.' }, 403)
  }
  return user.id as string
}

function missingKey() {
  return json(
    {
      error: 'missing_secret',
      secret: 'OPENAI_API_KEY',
      message:
        'Falta o segredo OPENAI_API_KEY no projeto Supabase, na função news-drafts. Sem essa chave a busca não reescreve o texto.',
    },
    503,
  )
}

async function writeDraft(sources: Source[], previous?: string): Promise<Draft | { skip: string }> {
  const key = Deno.env.get('OPENAI_API_KEY')
  if (!key) throw new Error('OPENAI_API_KEY')
  const model = Deno.env.get('OPENAI_MODEL') || 'gpt-4.1-mini'
  const packed = sources
    .map(
      (source, index) =>
        `Fonte ${index + 1}: ${source.outlet}\nTítulo: ${source.title}\nData: ${source.published_at ?? 'não informada'}\nURL: ${source.url}\nTrecho: ${source.excerpt}`,
    )
    .join('\n\n')
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({
      model,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `Você redige a seção Notícia do Uixi, diretório de Uberaba-MG. ${WRITING_RULES} Responda só JSON com title, summary e body, ou {"skip":true,"reason":"..."} quando a pauta não for de Uberaba ou as fontes não sustentarem uma matéria.`,
        },
        {
          role: 'user',
          content: `${previous ? `A tentativa anterior foi recusada: ${previous}\n\n` : ''}Fontes:\n${packed}`,
        },
      ],
    }),
  })
  const payload = await response.json()
  if (!response.ok) {
    const message = payload?.error?.message || 'A IA não respondeu.'
    throw new Error(message)
  }
  const content = payload?.choices?.[0]?.message?.content
  if (typeof content !== 'string') throw new Error('A IA devolveu um formato inválido.')
  const parsed = JSON.parse(content) as {
    skip?: boolean
    reason?: string
    title?: string
    summary?: string
    body?: string
  }
  if (parsed.skip) return { skip: parsed.reason || 'Pauta recusada.' }
  const title = parsed.title?.trim() ?? ''
  const summary = parsed.summary?.trim() ?? ''
  const body = parsed.body?.trim() ?? ''
  if (title.length < 8 || summary.length < 20 || body.length < 120) {
    return { skip: 'O texto ficou curto demais para publicar como rascunho.' }
  }
  return { title: title.slice(0, 180), summary: summary.slice(0, 400), body: body.slice(0, 12000) }
}

function acceptDraft(draft: Draft, sources: Source[]) {
  const excerpts = sources.map((source) => source.excerpt)
  const sourceText = sources
    .map((source) => `${source.title} ${source.excerpt} ${source.published_at ?? ''}`)
    .join('\n')
  if (copiesSource(draft.body, excerpts) || copiesSource(draft.title, excerpts)) {
    return 'O texto repetiu um trecho da fonte.'
  }
  const numbers = unsupportedNumbers(`${draft.title} ${draft.summary} ${draft.body}`, sourceText)
  if (numbers.length > 0) return `Há número que não está nas fontes: ${numbers.slice(0, 4).join(', ')}.`
  return ''
}

async function originalDraft(sources: Source[]) {
  let feedback = ''
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const draft = await writeDraft(sources, feedback)
    if ('skip' in draft) return draft
    feedback = acceptDraft(draft, sources)
    if (!feedback) return draft
  }
  return { skip: feedback || 'O texto não ficou original.' }
}

function sourcesOf(items: RssItem[]): Source[] {
  const seen = new Set<string>()
  const sources: Source[] = []
  for (const item of items) {
    if (seen.has(item.url)) continue
    seen.add(item.url)
    sources.push({
      title: item.title,
      outlet: item.outlet,
      url: item.url,
      published_at: item.publishedAt,
      excerpt: item.excerpt,
    })
    if (sources.length === 4) break
  }
  return sources
}

async function uniqueSlug(title: string) {
  const base = slugify(title)
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const slug = attempt === 0 ? base : `${base}-${attempt + 1}`
    const rows = await rest(`news_articles?slug=eq.${encodeURIComponent(slug)}&select=id`, {
      method: 'GET',
    })
    if (!Array.isArray(rows) || rows.length === 0) return slug
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`
}

async function insertDraft(
  draft: Draft,
  sources: Source[],
  clusterKey: string,
  adminId: string,
) {
  const slug = await uniqueSlug(draft.title)
  const rows = await rest('news_articles', {
    method: 'POST',
    prefer: 'return=representation',
    body: JSON.stringify({
      title: draft.title,
      slug,
      summary: draft.summary,
      body: draft.body,
      reading_minutes: readingMinutes(draft.body),
      sources,
      status: 'draft',
      generated_by_ai: true,
      cluster_key: clusterKey,
      created_by: adminId,
    }),
  })
  const row = Array.isArray(rows) ? rows[0] : rows
  return { id: row.id as string, title: draft.title, slug }
}

async function collect(windowKey: WindowKey, adminId: string) {
  const when = WINDOWS[windowKey]
  const [city, region] = await Promise.all([
    readRss(`Uberaba ${when}`),
    readRss(`"Uberaba" MG ${when}`),
  ])
  const byUrl = new Map<string, RssItem>()
  for (const item of [...city, ...region]) {
    if (!byUrl.has(item.url)) byUrl.set(item.url, item)
  }
  const clusters = clusterNews([...byUrl.values()]).slice(0, 8)
  const existing = await rest(
    'news_articles?select=cluster_key,title&status=in.(draft,published)',
    { method: 'GET' },
  )
  const knownKeys = new Set(
    (Array.isArray(existing) ? existing : []).map((row) => String(row.cluster_key)),
  )
  const knownTitles = new Set(
    (Array.isArray(existing) ? existing : []).map((row) =>
      String(row.title).toLocaleLowerCase('pt-BR'),
    ),
  )
  const created: { id: string; title: string; slug: string }[] = []
  const skipped: { title: string; reason: string }[] = []
  for (const cluster of clusters) {
    if (created.length >= 3) break
    const label = cluster.items[0]?.title || 'Pauta'
    if (knownKeys.has(cluster.key)) {
      skipped.push({ title: label, reason: 'Já existe um rascunho ou uma matéria desta pauta.' })
      continue
    }
    const sources = sourcesOf(cluster.items)
    if (sources.length === 0 || sources.every((source) => source.excerpt.length < 40)) {
      skipped.push({ title: label, reason: 'A fonte não trouxe texto suficiente para reescrever.' })
      continue
    }
    const draft = await originalDraft(sources)
    if ('skip' in draft) {
      skipped.push({ title: label, reason: draft.skip })
      continue
    }
    if (knownTitles.has(draft.title.toLocaleLowerCase('pt-BR'))) {
      skipped.push({ title: draft.title, reason: 'Já existe uma matéria com este título.' })
      continue
    }
    created.push(await insertDraft(draft, sources, cluster.key, adminId))
    knownTitles.add(draft.title.toLocaleLowerCase('pt-BR'))
  }
  return {
    created,
    skipped,
    message:
      created.length > 0
        ? `${created.length} rascunho${created.length === 1 ? '' : 's'} pronto${created.length === 1 ? '' : 's'} para revisão. Nada foi publicado.`
        : 'Nenhum rascunho novo. Veja o motivo em cada pauta pulada.',
  }
}

async function rewrite(id: string) {
  const rows = await rest(`news_articles?id=eq.${id}&select=id,status,sources,title`, {
    method: 'GET',
  })
  const row = Array.isArray(rows) ? rows[0] : null
  if (!row) return json({ message: 'Rascunho não encontrado.' }, 404)
  if (row.status === 'published') {
    return json({ message: 'Matéria publicada não é reescrita por aqui. Recuse ou edite antes.' }, 409)
  }
  const sources = Array.isArray(row.sources) ? (row.sources as Source[]) : []
  const draft = await originalDraft(sources)
  if ('skip' in draft) return json({ message: draft.skip }, 422)
  await rest(`news_articles?id=eq.${id}`, {
    method: 'PATCH',
    prefer: 'return=minimal',
    body: JSON.stringify({
      title: draft.title,
      summary: draft.summary,
      body: draft.body,
      reading_minutes: readingMinutes(draft.body),
      status: 'draft',
      generated_by_ai: true,
    }),
  })
  return { id, title: draft.title, message: 'Rascunho reescrito. Continua sem publicar.' }
}

async function verify(id: string) {
  const rows = await rest(`news_articles?id=eq.${id}&select=sources`, { method: 'GET' })
  const row = Array.isArray(rows) ? rows[0] : null
  if (!row) return json({ message: 'Notícia não encontrada.' }, 404)
  const sources = Array.isArray(row.sources) ? (row.sources as Source[]) : []
  const checks = await Promise.all(
    sources.map(async (source) => {
      try {
        const response = await fetch(source.url, {
          method: 'GET',
          redirect: 'follow',
          headers: { 'User-Agent': 'UixiNews/1.0' },
          signal: AbortSignal.timeout(8000),
        })
        return { url: source.url, outlet: source.outlet, ok: response.ok, status: response.status }
      } catch {
        return { url: source.url, outlet: source.outlet, ok: false, status: 0 }
      }
    }),
  )
  return { checks }
}

export async function handle(req: Request) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204 })
  if (req.method !== 'POST') return json({ message: 'Método inválido.' }, 405)
  try {
    const admin = await requireAdmin(req)
    if (admin instanceof Response) return admin
    if (!Deno.env.get('OPENAI_API_KEY')) return missingKey()
    const body = await req.json()
    const action = body?.action
    if (action === 'collect') {
      const windowKey: WindowKey = body?.window in WINDOWS ? body.window : '7d'
      return json(await collect(windowKey, admin))
    }
    if (typeof body?.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(body.id)) {
      return json({ message: 'Informe a notícia.' }, 400)
    }
    if (action === 'rewrite' || action === 'verify') {
      const result = action === 'rewrite' ? await rewrite(body.id) : await verify(body.id)
      return result instanceof Response ? result : json(result)
    }
    return json({ message: 'Ação inválida.' }, 400)
  } catch (error) {
    if (error instanceof Error && error.message === 'OPENAI_API_KEY') return missingKey()
    const message = error instanceof Error ? error.message : 'Não foi possível concluir.'
    const status = /não existe|schema cache|news_articles/i.test(message) ? 503 : 500
    return json(
      {
        message: /news_articles|schema cache|não existe/i.test(message)
          ? 'A tabela de notícias ainda não existe. Aplique a migração no Supabase antes de buscar.'
          : message,
      },
      status,
    )
  }
}

if (import.meta.main) Deno.serve(handle)
