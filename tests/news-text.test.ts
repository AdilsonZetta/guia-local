import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import {
  WRITING_RULES,
  clusterNews,
  copiesSource,
  parseRss,
  slugify,
  unsupportedNumbers,
} from '../supabase/functions/news-drafts/text.ts'

const RSS = `<?xml version="1.0"?>
<rss><channel>
<item>
  <title><![CDATA[Feira livre muda de horário no centro - Jornal de Uberaba]]></title>
  <link>https://news.google.com/rss/articles/feira-jornal</link>
  <pubDate>Wed, 02 Dec 2026 12:00:00 GMT</pubDate>
  <description><![CDATA[A prefeitura de Uberaba mudou o horário da feira livre no centro a partir desta semana, segundo o anúncio feito na manhã de quarta-feira.]]></description>
  <source url="https://example.com/feira">Jornal de Uberaba</source>
</item>
<item>
  <title>Feira livre muda de horário no centro da cidade - G1 Triângulo</title>
  <link>https://news.google.com/rss/articles/feira-g1</link>
  <pubDate>Wed, 02 Dec 2026 15:00:00 GMT</pubDate>
  <description>Comerciantes da feira livre do centro de Uberaba terão novo horário de funcionamento ainda nesta semana.</description>
  <source url="https://example.com/g1">G1 Triângulo</source>
</item>
<item>
  <title>Time local estreia no estadual - Rádio Uberaba</title>
  <link>https://news.google.com/rss/articles/time</link>
  <description>O elenco principal foi relacionado para a estreia do campeonato, com torcida no estádio municipal.</description>
  <source url="https://example.com/radio">Rádio Uberaba</source>
</item>
</channel></rss>`

describe('parseRss', () => {
  it('reads Google News items and drops the outlet from the title', () => {
    const items = parseRss(RSS)
    assert.equal(items.length, 3)
    assert.equal(items[0]?.title, 'Feira livre muda de horário no centro')
    assert.equal(items[0]?.outlet, 'Jornal de Uberaba')
    assert.equal(items[0]?.url, 'https://news.google.com/rss/articles/feira-jornal')
    assert.match(items[0]?.excerpt ?? '', /feira livre/)
  })
})

describe('clusterNews', () => {
  it('groups the same Uberaba event and keeps a different story apart', () => {
    const clusters = clusterNews(parseRss(RSS))
    assert.equal(clusters.length, 2)
    const fair = clusters.find((cluster) => cluster.items.length === 2)
    assert.ok(fair)
    assert.equal(clusters.filter((cluster) => cluster.items.length === 1).length, 1)
  })
})

describe('copiesSource', () => {
  const excerpt =
    'A prefeitura de Uberaba mudou o horário da feira livre no centro a partir desta semana, segundo o anúncio feito na manhã de quarta-feira.'

  it('flags a body that repeats a long stretch of the source', () => {
    assert.equal(copiesSource(`Segundo o jornal, ${excerpt}`, [excerpt]), true)
  })

  it('accepts a rewrite that does not reuse the source wording', () => {
    assert.equal(
      copiesSource(
        'A feira do centro passa a abrir mais cedo. A mudança vale ainda nesta semana, de acordo com a prefeitura.',
        [excerpt],
      ),
      false,
    )
  })
})

describe('unsupportedNumbers', () => {
  it('rejects a figure that the sources do not contain', () => {
    assert.deepEqual(
      unsupportedNumbers('A feira reúne 120 barracas.', 'A feira muda de horário nesta semana.'),
      ['120'],
    )
  })

  it('keeps a figure that already appears in the source', () => {
    assert.deepEqual(
      unsupportedNumbers('São 120 barracas.', 'A organização falou em 120 barracas.'),
      [],
    )
  })
})

describe('slugify', () => {
  it('builds a portuguese slug', () => {
    assert.equal(slugify('Feira livre em Uberaba'), 'feira-livre-em-uberaba')
  })
})

describe('writing rules', () => {
  it('forbids copying and invented facts', () => {
    assert.match(WRITING_RULES, /Não copie frases/)
    assert.match(WRITING_RULES, /Não invente números/)
  })
})

describe('news migration', () => {
  const sql = readFileSync(
    new URL('../supabase/migrations/20261203230000_news_articles.sql', import.meta.url),
    'utf8',
  )

  it('forces new rows to stay drafts and lets only an admin publish', () => {
    assert.match(sql, /Notícia nova entra como rascunho/)
    assert.match(sql, /Só um administrador pode publicar uma notícia/)
    assert.match(sql, /O texto repete um trecho da fonte/)
    assert.match(sql, /status = 'published'/)
  })
})
