import { describe, expect, it } from 'vitest'
import { groupByBook } from './group-by-book'

describe('groupByBook', () => {
  it('puts books in Bible order and verses by chapter, then verse', () => {
    const items = [
      { bookId: 'JHN', chapter: 3, verse: 16 },
      { bookId: 'GEN', chapter: 17, verse: 5 },
      { bookId: 'GEN', chapter: 14, verse: 5 },
      { bookId: 'GEN', chapter: 14, verse: 2 },
      { bookId: 'EXO', chapter: 1, verse: 1 },
      { bookId: 'JHN', chapter: 1, verse: 1 },
    ] as const
    expect(groupByBook(items).map((g) => [g.bookId, g.items.map((i) => `${i.chapter}:${i.verse}`)])).toEqual([
      ['GEN', ['14:2', '14:5', '17:5']],
      ['EXO', ['1:1']],
      ['JHN', ['1:1', '3:16']],
    ])
  })

  it('gives nothing for nothing', () => {
    expect(groupByBook([])).toEqual([])
  })
})
