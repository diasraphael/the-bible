import { describe, expect, it } from 'vitest'
import { getBook } from '../bible/navigation.ts'
import { dailyVerses, verseForDate } from './verse-of-the-day.ts'

const key = ({ bookId, chapter, verse }: { bookId: string; chapter: number; verse: number }) => `${bookId} ${chapter}:${verse}`

describe('dailyVerses', () => {
  it('has 366 different verses, all in real books and chapters', () => {
    expect(dailyVerses).toHaveLength(366)
    expect(new Set(dailyVerses.map(key)).size).toBe(366)
    for (const ref of dailyVerses) {
      expect(ref.chapter, key(ref)).toBeLessThanOrEqual(getBook(ref.bookId)?.chapters ?? 0)
    }
  })

  it('never takes two days in a row from the same book', () => {
    for (let i = 1; i < dailyVerses.length; i++) {
      expect(dailyVerses[i]!.bookId, `day ${i}`).not.toBe(dailyVerses[i - 1]!.bookId)
    }
  })
})

describe('verseForDate', () => {
  it('keeps the same verse all day and moves on at midnight', () => {
    const morning = verseForDate(new Date(2026, 11, 23, 0, 1))
    expect(verseForDate(new Date(2026, 11, 23, 23, 59))).toEqual(morning)
    expect(verseForDate(new Date(2026, 11, 24, 0, 1))).not.toEqual(morning)
  })

  it('gives each day of a leap year its own verse', () => {
    const seen = new Set<string>()
    for (let day = 0; day < 366; day++) seen.add(key(verseForDate(new Date(2028, 0, 1 + day, 12))))
    expect(seen.size).toBe(366)
  })

  it('shows the same verse on the same date every year', () => {
    expect(verseForDate(new Date(2027, 2, 1))).toEqual(verseForDate(new Date(2028, 2, 1)))
    expect(verseForDate(new Date(2026, 11, 31))).toEqual(dailyVerses[365])
    expect(verseForDate(new Date(2028, 1, 29))).toEqual(dailyVerses[59])
  })

  it('opens the year with Lamentations 3:23 and has Luke 2:10 on Christmas Day', () => {
    expect(key(verseForDate(new Date(2027, 0, 1)))).toBe('LAM 3:23')
    expect(key(verseForDate(new Date(2027, 11, 25)))).toBe('LUK 2:10')
  })
})
