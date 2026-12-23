import type { BookId } from '../bible/books.ts'

export type DailyVerse = { bookId: BookId; chapter: number; verse: number }

/**
 * Bundled with the app, so the verse of the day works offline. One per day in order, then it
 * starts again. Every entry is checked against the KJV and WEB files by
 * scripts/generated-files.test.ts.
 */
export const dailyVerses: readonly DailyVerse[] = [
  { bookId: 'JHN', chapter: 1, verse: 5 },
  { bookId: 'PSA', chapter: 23, verse: 1 },
  { bookId: 'JHN', chapter: 3, verse: 16 },
  { bookId: 'ROM', chapter: 8, verse: 28 },
  { bookId: 'PHP', chapter: 4, verse: 13 },
  { bookId: 'PRO', chapter: 3, verse: 5 },
  { bookId: 'ISA', chapter: 40, verse: 31 },
  { bookId: 'JER', chapter: 29, verse: 11 },
  { bookId: 'MAT', chapter: 11, verse: 28 },
  { bookId: 'PSA', chapter: 46, verse: 1 },
  { bookId: '1CO', chapter: 13, verse: 4 },
  { bookId: 'JOS', chapter: 1, verse: 9 },
  { bookId: 'PSA', chapter: 119, verse: 105 },
  { bookId: 'ROM', chapter: 12, verse: 2 },
  { bookId: 'GAL', chapter: 5, verse: 22 },
  { bookId: 'HEB', chapter: 11, verse: 1 },
  { bookId: 'MAT', chapter: 5, verse: 14 },
  { bookId: 'PSA', chapter: 121, verse: 1 },
  { bookId: 'LAM', chapter: 3, verse: 22 },
  { bookId: 'JHN', chapter: 14, verse: 27 },
  { bookId: 'EPH', chapter: 2, verse: 8 },
  { bookId: '2TI', chapter: 1, verse: 7 },
  { bookId: 'PSA', chapter: 27, verse: 1 },
  { bookId: 'MIC', chapter: 6, verse: 8 },
  { bookId: 'MAT', chapter: 6, verse: 33 },
  { bookId: 'ISA', chapter: 41, verse: 10 },
  { bookId: 'JHN', chapter: 8, verse: 12 },
  { bookId: 'PSA', chapter: 34, verse: 8 },
  { bookId: '1JN', chapter: 4, verse: 19 },
  { bookId: 'COL', chapter: 3, verse: 23 },
  { bookId: 'PRO', chapter: 16, verse: 3 },
  { bookId: 'ROM', chapter: 15, verse: 13 },
  { bookId: 'DEU', chapter: 31, verse: 6 },
  { bookId: 'PSA', chapter: 37, verse: 4 },
  { bookId: 'JHN', chapter: 15, verse: 5 },
  { bookId: 'MAT', chapter: 5, verse: 9 },
  { bookId: '2CO', chapter: 5, verse: 17 },
  { bookId: 'PSA', chapter: 91, verse: 1 },
  { bookId: 'ISA', chapter: 26, verse: 3 },
  { bookId: 'JAS', chapter: 1, verse: 5 },
  { bookId: 'ECC', chapter: 3, verse: 1 },
  { bookId: 'PSA', chapter: 100, verse: 4 },
  { bookId: '1PE', chapter: 5, verse: 7 },
  { bookId: 'HEB', chapter: 13, verse: 8 },
  { bookId: 'JHN', chapter: 11, verse: 25 },
  { bookId: 'ROM', chapter: 5, verse: 8 },
  { bookId: 'PSA', chapter: 139, verse: 14 },
  { bookId: 'NUM', chapter: 6, verse: 24 },
  { bookId: 'MAT', chapter: 28, verse: 20 },
  { bookId: 'PHP', chapter: 4, verse: 6 },
  { bookId: 'ZEP', chapter: 3, verse: 17 },
  { bookId: 'PSA', chapter: 16, verse: 11 },
  { bookId: 'GEN', chapter: 1, verse: 1 },
  { bookId: 'JHN', chapter: 10, verse: 10 },
  { bookId: 'ISA', chapter: 9, verse: 6 },
  { bookId: '1TH', chapter: 5, verse: 16 },
  { bookId: 'PSA', chapter: 118, verse: 24 },
  { bookId: 'REV', chapter: 21, verse: 4 },
  { bookId: 'LUK', chapter: 1, verse: 37 },
  { bookId: 'NEH', chapter: 8, verse: 10 },
]

/** The verse for a calendar day: the same all day, the next one tomorrow. */
export function verseForDate(date: Date): DailyVerse {
  // Whole days since 1970-01-01 in the user's time zone, so it changes at local midnight.
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000)
  return dailyVerses[day % dailyVerses.length]!
}
