import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { eventBucket, filterEvents, type CityEvent } from '../src/lib/event-feed.ts'
import { speechSentences } from '../src/lib/speech-text.ts'

function event(partial: Partial<CityEvent> & Pick<CityEvent, 'starts_at'>): CityEvent {
  return {
    id: partial.starts_at,
    slug: 'evento',
    title: 'Evento',
    summary: 'Resumo do evento publicado.',
    description: 'Descrição.',
    ends_at: partial.starts_at,
    show_time: true,
    venue_name: 'Praça',
    address: null,
    maps_query: 'Uberaba',
    price_label: null,
    is_free: false,
    category: 'Cultura',
    tags: [],
    source_name: 'Fonte',
    source_url: 'https://example.com',
    ...partial,
  }
}

describe('event feed', () => {
  const now = new Date('2026-12-05T16:00:00-03:00')

  it('keeps Saturday and Sunday in this week and moves Monday forward', () => {
    assert.equal(eventBucket('2026-12-05T09:30:00-03:00', now), 'week')
    assert.equal(eventBucket('2026-12-06T08:00:00-03:00', now), 'week')
    assert.equal(eventBucket('2026-12-07T19:30:00-03:00', now), 'later')
  })

  it('filters free, shows, Christmas and family tags', () => {
    const rows = [
      event({ starts_at: '2026-12-14T19:00:00-03:00', is_free: true, tags: ['natal', 'familia'] }),
      event({ starts_at: '2026-12-18T20:00:00-03:00', tags: ['show', 'natal'], is_free: true }),
    ]
    assert.equal(filterEvents(rows, 'shows').length, 1)
    assert.equal(filterEvents(rows, 'natal').length, 2)
    assert.equal(filterEvents(rows, 'familia').length, 1)
    assert.equal(filterEvents(rows, null).length, 2)
  })
})

describe('speech sentences', () => {
  it('reads the headline, the summary and the body as separate phrases', () => {
    const sentences = speechSentences(
      'Título direto da matéria',
      'Uma linha que resume o fato.',
      'Primeiro parágrafo curto.\n\n- Item anunciado',
    )
    assert.deepEqual(sentences, [
      'Título direto da matéria',
      'Uma linha que resume o fato.',
      'Primeiro parágrafo curto.',
      'Item anunciado',
    ])
  })
})
