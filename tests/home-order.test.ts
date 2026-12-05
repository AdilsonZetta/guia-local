import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { cityBusinessOrder } from '../src/lib/home-feed.ts'

describe('cityBusinessOrder', () => {
  it('keeps home_pin order and then appends other businesses once', () => {
    const pins = [
      { id: 'b', name: 'Segundo', home_pin: 2 },
      { id: 'a', name: 'Primeiro', home_pin: 1 },
    ]
    const others = [
      { id: 'a', name: 'Primeiro', home_pin: 1 },
      { id: 'c', name: 'Outro', home_pin: null },
    ]
    assert.deepEqual(
      cityBusinessOrder(pins, others).map((item) => item.id),
      ['b', 'a', 'c'],
    )
  })
})