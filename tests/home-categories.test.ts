import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  HOME_CATEGORY_STEP,
  homeCategoryWindow,
  initialHomeCategoryCount,
  orderHomeCategories,
} from '../src/lib/home-categories.ts'

const sample = [
  { name: 'Limpeza', show_on_home: true },
  { name: 'Alimentação', show_on_home: false },
  { name: 'Eletricista', show_on_home: true },
  { name: 'Beleza', show_on_home: false },
  { name: 'Encanador', show_on_home: true },
  { name: 'Saúde', show_on_home: false },
  { name: 'Pets', show_on_home: true },
  { name: 'Eventos', show_on_home: false },
  { name: 'Educação', show_on_home: false },
]

describe('home categories', () => {
  it('keeps home categories first and preserves each group order', () => {
    assert.deepEqual(
      orderHomeCategories(sample).map((category) => category.name),
      ['Limpeza', 'Eletricista', 'Encanador', 'Pets', 'Alimentação', 'Beleza', 'Saúde', 'Eventos', 'Educação'],
    )
  })

  it('starts at the marked home set when more categories exist', () => {
    assert.equal(initialHomeCategoryCount(sample), 4)
  })

  it('reveals a few more per step until every category is visible', () => {
    const first = homeCategoryWindow(sample, 0)
    assert.equal(first.shown, 4)
    assert.equal(first.canExpand, true)
    assert.equal(first.canCollapse, false)
    assert.deepEqual(
      first.visible.map((category) => category.name),
      ['Limpeza', 'Eletricista', 'Encanador', 'Pets'],
    )

    const second = homeCategoryWindow(sample, HOME_CATEGORY_STEP)
    assert.equal(second.shown, 8)
    assert.equal(second.visible.at(-1)?.name, 'Eventos')

    const third = homeCategoryWindow(sample, HOME_CATEGORY_STEP * 2)
    assert.equal(third.shown, sample.length)
    assert.equal(third.canExpand, false)
    assert.equal(third.canCollapse, true)
    assert.equal(third.visible.length, sample.length)
  })

  it('does not offer a shorter first page when every category is already on the home row', () => {
    const allHome = sample.map((category) => ({ ...category, show_on_home: true }))
    const windowed = homeCategoryWindow(allHome, 0)
    assert.equal(windowed.shown, allHome.length)
    assert.equal(windowed.canExpand, false)
  })

  it('falls back to a short first page when none are marked for the home row', () => {
    const none = sample.map((category) => ({ ...category, show_on_home: false }))
    assert.equal(initialHomeCategoryCount(none), 6)
    assert.equal(homeCategoryWindow(none, 0).visible[0]?.name, 'Limpeza')
  })
})
