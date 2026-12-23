import { describe, expect, it } from 'vitest'
import { dailyVerses, verseForDate } from './verse-of-the-day.ts'

describe('verseForDate', () => {
  it('keeps the same verse all day and moves on at midnight', () => {
    const morning = verseForDate(new Date(2026, 11, 23, 0, 1))
    expect(verseForDate(new Date(2026, 11, 23, 23, 59))).toEqual(morning)
    expect(verseForDate(new Date(2026, 11, 24, 0, 1))).not.toEqual(morning)
  })

  it('uses every verse before repeating', () => {
    const seen = new Set<string>()
    for (let i = 0; i < dailyVerses.length; i++) {
      const { bookId, chapter, verse } = verseForDate(new Date(2026, 0, 1 + i, 12))
      seen.add(`${bookId} ${chapter}:${verse}`)
    }
    expect(seen.size).toBe(dailyVerses.length)
  })
})
