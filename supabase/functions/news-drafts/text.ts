/** Pure helpers for the Uberaba news draft pipeline. No network and no Deno APIs. */

export type RssItem = {
  title: string
  url: string
  outlet: string
  publishedAt: string | null
  excerpt: string
  guid: string
}

export type NewsCluster = {
  key: string
  items: RssItem[]
}

const STOP = new Set([
  'para',
  'como',
  'mais',
  'sobre',
  'depois',
  'entre',
  'pela',
  'pelo',
  'essa',
  'esse',
  'esta',
  'este',
  'uberaba',
  'minas',
  'gerais',
])

export const WRITING_RULES = [
  'Escreva em português do Brasil, com tom claro.',
  'O texto tem de ser original. Não copie frases nem trechos distintivos das fontes.',
  'Não invente números, nomes, preços, datas ou acontecimentos que não estejam nas fontes.',
  'Se as fontes não forem sobre Uberaba, recuse a pauta.',
  'Estruture o corpo com títulos ## e ### e parágrafos curtos.',
  'Quando afirmar um fato, mencione o veículo que o publicou.',
  'O título não pode repetir a manchete da fonte.',
].join(' ')

export function decodeXml(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
}

export function stripHtml(value: string) {
  return decodeXml(value)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function normalize(value: string) {
  return stripHtml(value)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function slugify(input: string) {
  const slug = normalize(input).replace(/\s+/g, '-').replace(/^-|-$/g, '').slice(0, 80)
  return slug || 'noticia'
}

export function readingMinutes(body: string) {
  const words = body.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.min(30, Math.round(words / 200)))
}

function tagValue(block: string, name: string) {
  const pattern = new RegExp(`<${name}(\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i')
  const match = block.match(pattern)
  return match ? stripHtml(match[2] ?? '') : ''
}

function sourceFrom(block: string, title: string) {
  const match = block.match(/<source\b([^>]*)>([\s\S]*?)<\/source>/i)
  const outlet = match ? stripHtml(match[2] ?? '') : ''
  const urlMatch = match?.[1]?.match(/\burl="([^"]+)"/i)
  const suffix = title.split(' - ').at(-1)?.trim() ?? ''
  return {
    outlet: outlet || (suffix && suffix !== title ? suffix : 'Veículo'),
    url: urlMatch?.[1] ?? '',
  }
}

function linkFrom(block: string) {
  const text = tagValue(block, 'link')
  if (/^https?:\/\//i.test(text)) return text
  const atom = block.match(/<link\b[^>]*\bhref="(https?:\/\/[^"]+)"/i)
  return atom?.[1] ?? ''
}

export function parseRss(xml: string): RssItem[] {
  const items: RssItem[] = []
  const pattern = /<item\b[^>]*>([\s\S]*?)<\/item>/gi
  for (const match of xml.matchAll(pattern)) {
    const block = match[1] ?? ''
    const title = tagValue(block, 'title')
    const url = linkFrom(block)
    if (!title || !/^https?:\/\//i.test(url)) continue
    const source = sourceFrom(block, title)
    const published = tagValue(block, 'pubDate')
    const publishedAt = published ? new Date(published).toISOString() : null
    const excerpt = tagValue(block, 'description') || tagValue(block, 'content:encoded')
    items.push({
      title: title.replace(/\s+-\s+[^-]+$/, '').trim() || title,
      url,
      outlet: source.outlet,
      publishedAt: publishedAt && !Number.isNaN(Date.parse(publishedAt)) ? publishedAt : null,
      excerpt: excerpt.slice(0, 500),
      guid: tagValue(block, 'guid') || url,
    })
  }
  return items
}

function tokens(title: string) {
  return new Set(normalize(title).split(' ').filter((word) => word.length > 3 && !STOP.has(word)))
}

function jaccard(a: Set<string>, b: Set<string>) {
  if (a.size === 0 || b.size === 0) return 0
  let shared = 0
  for (const token of a) if (b.has(token)) shared += 1
  return shared / (a.size + b.size - shared)
}

function hashKey(value: string) {
  let hash = 5381
  for (let i = 0; i < value.length; i += 1) {
    hash = ((hash << 5) + hash + value.charCodeAt(i)) >>> 0
  }
  return `uberaba-${hash.toString(16)}`
}

export function clusterNews(items: RssItem[]): NewsCluster[] {
  const clusters: { tokens: Set<string>; items: RssItem[] }[] = []
  for (const item of items) {
    const itemTokens = tokens(item.title)
    const found = clusters.find((cluster) => jaccard(cluster.tokens, itemTokens) >= 0.45)
    if (found) {
      found.items.push(item)
      for (const token of itemTokens) found.tokens.add(token)
    } else {
      clusters.push({ tokens: itemTokens, items: [item] })
    }
  }
  return clusters.map((cluster) => ({
    key: hashKey([...cluster.tokens].sort().join('|') || normalize(cluster.items[0]?.title ?? '')),
    items: cluster.items,
  }))
}

export function copiesSource(body: string, excerpts: string[]) {
  const normalizedBody = normalize(body)
  for (const excerpt of excerpts) {
    const text = normalize(excerpt)
    if (text.length < 80) continue
    if (normalizedBody.includes(text)) return true
    for (let index = 0; index + 80 <= text.length; index += 40) {
      if (normalizedBody.includes(text.slice(index, index + 80))) return true
    }
  }
  return false
}

export function unsupportedNumbers(body: string, sourceText: string) {
  const found = body.match(/\d{2,}(?:[.\s]\d{3})*(?:,\d+)?/g) ?? []
  const haystack = sourceText
  const compact = sourceText.replace(/\./g, '')
  return [...new Set(found.filter((number) => !haystack.includes(number) && !compact.includes(number.replace(/\./g, ''))))]
}
