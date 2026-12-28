import { describe, expect, it } from 'vitest'
import { groupByBook, joinNeighbours } from './group-by-book'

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

describe('joinNeighbours', () => {
  it('joins verses that follow each other in a chapter', () => {
    const items = [
      { bookId: 'GEN', chapter: 5, verse: 1 },
      { bookId: 'GEN', chapter: 5, verse: 2 },
      { bookId: 'GEN', chapter: 5, verse: 3 },
      { bookId: 'GEN', chapter: 5, verse: 5 },
      { bookId: 'GEN', chapter: 6, verse: 1 },
    ] as const
    expect(joinNeighbours(items).map((p) => p.map((i) => `${i.chapter}:${i.verse}`))).toEqual([['5:1', '5:2', '5:3'], ['5:5'], ['6:1']])
  })

  it('keeps apart neighbours that are not alike', () => {
    const items = [
      { bookId: 'GEN', chapter: 5, verse: 1, color: 'yellow' },
      { bookId: 'GEN', chapter: 5, verse: 2, color: 'yellow' },
      { bookId: 'GEN', chapter: 5, verse: 3, color: 'green' },
    ] as const
    expect(joinNeighbours(items, (a, b) => a.color === b.color).map((p) => p.length)).toEqual([2, 1])
  })
})
