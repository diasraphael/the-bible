import { describe, expect, it } from 'vitest'
import type { Chapter } from './types.ts'
import { versesOf } from './verses.ts'

describe('versesOf', () => {
  it('joins poetry lines with a space, but not between Chinese characters', () => {
    const chapter: Chapter = {
      n: 1,
      blocks: [
        { k: 'q1', c: [{ v: 1 }, 'The LORD is my shepherd;'] },
        { k: 'q2', c: ['I shall not want. “Go.”'] },
        { k: 'q1', c: [{ v: 2 }, '但他手持强弓，'] },
        { k: 'q2', c: ['双臂稳健有力。'] },
      ],
    }
    expect(versesOf(chapter)).toEqual([
      { n: 1, text: 'The LORD is my shepherd; I shall not want. “Go.”' },
      { n: 2, text: '但他手持强弓，双臂稳健有力。' },
    ])
  })
})
