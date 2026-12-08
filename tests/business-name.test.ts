import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { hasRealBusinessName } from '../src/lib/business-name.ts'
import { categoryMark } from '../src/lib/category-marks.ts'

describe('hasRealBusinessName', () => {
  it('hides placeholders and keeps real names', () => {
    assert.equal(hasRealBusinessName('.'), false)
    assert.equal(hasRealBusinessName('E'), false)
    assert.equal(hasRealBusinessName('  '), false)
    assert.equal(hasRealBusinessName('Ubox Uberaba MG'), true)
    assert.equal(hasRealBusinessName('ALE'), true)
  })
})

describe('category marks', () => {
  it('uses the home label and icon for Alimentação, Beleza and Pets', () => {
    assert.equal(categoryMark('alimentacao', 'Alimentação').label, 'Comer')
    assert.equal(categoryMark('beleza-e-estetica', 'Beleza e estética').label, 'Beleza e estética')
    assert.equal(categoryMark('pet', 'Pets').label, 'Pets')
    assert.equal(
      categoryMark('alimentacao').Icon,
      categoryMark('alimentacao', 'Alimentação', 'utensils').Icon,
    )
  })
})
