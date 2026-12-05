import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { groupNewsByCategory, newsCategories } from '../src/lib/news-groups.ts'

describe('news groups', () => {
  it('lists only categories that exist and keeps their first-seen order', () => {
    const rows = [
      { category: 'Cultura' },
      { category: 'Cidade' },
      { category: 'Cultura' },
      { category: 'Saúde' },
    ]
    assert.deepEqual(newsCategories(rows), ['Cultura', 'Cidade', 'Saúde'])
    const groups = groupNewsByCategory(rows)
    assert.deepEqual(
      groups.map((group) => [group.category, group.articles.length]),
      [
        ['Cultura', 2],
        ['Cidade', 1],
        ['Saúde', 1],
      ],
    )
  })
})