import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  HOME_CATEGORY_PAGE,
  appendById,
  nextPageOffset,
  railWithPins,
  splitHomePins,
} from '../src/lib/home-feed.ts'

describe('home category pages', () => {
  it('asks for another page until the table is exhausted', () => {
    assert.equal(nextPageOffset(0, HOME_CATEGORY_PAGE, HOME_CATEGORY_PAGE, 17), 8)
    assert.equal(nextPageOffset(8, 8, HOME_CATEGORY_PAGE, 17), 16)
    assert.equal(nextPageOffset(16, 1, HOME_CATEGORY_PAGE, 17), null)
  })

  it('appends only categories that are not already in the row', () => {
    const first = [
      { id: 'limpeza', name: 'Limpeza' },
      { id: 'pets', name: 'Pets' },
    ]
    const next = [
      { id: 'pets', name: 'Pets' },
      { id: 'eventos', name: 'Eventos' },
    ]
    assert.deepEqual(
      appendById(first, next).map((item) => item.name),
      ['Limpeza', 'Pets', 'Eventos'],
    )
  })
})

describe('home pins', () => {
  const rows = [
    { id: 'ubox', name: 'Ubox', home_pin: 2 },
    { id: 'other', name: 'Outro', home_pin: null },
    { id: 'ujump', name: 'Ujump', home_pin: 1 },
  ]

  it('puts pin 1 on the featured block and later pins on the rail', () => {
    const split = splitHomePins(rows)
    assert.equal(split.hero?.id, 'ujump')
    assert.deepEqual(
      split.rail.map((item) => item.id),
      ['ubox'],
    )
  })

  it('starts the rail with the pins and does not repeat the hero or a pinned card', () => {
    const split = splitHomePins(rows)
    const rail = railWithPins(
      split.rail,
      [[{ id: 'ubox', name: 'Ubox' }, { id: 'ujump', name: 'Ujump' }, { id: 'cafe', name: 'Café' }]],
      split.hero?.id,
    )
    assert.deepEqual(
      rail.map((item) => item.id),
      ['ubox', 'cafe'],
    )
  })
})
