import type { BookId } from '../bible/books.ts'

export type DailyVerse = { bookId: BookId; chapter: number; verse: number }

/**
 * One verse for each day of the year, bundled with the app so it works offline. The same date
 * shows the same verse every year: entry 0 is 1 January, entry 59 is 29 February (leap years
 * only), entry 365 is 31 December. Lamentations 3:23 opens the year and Luke 2:10 falls on
 * 25 December.
 *
 * Well-known verses that stand on their own, from across the Bible, ordered so two days in a
 * row never come from the same book. scripts/generated-files.test.ts checks that each one has
 * text in every translation.
 */
const references = [
  // January
  'LAM 3:23', 'ACT 17:28', 'ISA 55:11', 'JON 2:9', 'ISA 40:29', 'GEN 1:31',
  'COL 3:12', 'PRO 3:5', '1CO 13:13', 'ISA 46:4', 'PRO 27:17', 'LAM 3:22',
  'PSA 66:20', 'GEN 18:14', 'EXO 3:14', 'MAT 11:28', 'ROM 5:5', 'PSA 9:10',
  'ACT 2:21', 'REV 21:5', '1SA 2:2', 'PSA 30:5', 'JHN 4:24', 'PSA 63:1',
  'PHP 4:4', 'PSA 9:1', 'MAL 3:6', 'MAT 4:4', 'PRO 4:23', 'MAT 7:12',
  '1TH 5:11',
  // February
  'DEU 6:5', 'MAT 5:5', 'PSA 62:8', 'HEB 4:16', 'REV 22:13', 'PSA 37:5',
  '2TI 1:7', 'SNG 8:7', 'JOS 24:15', 'COL 3:14', 'PSA 27:1', 'JAS 1:19',
  '1CO 13:4', 'PSA 103:12', '1CO 10:31', 'ISA 58:11', '1CO 10:13', 'PSA 20:4',
  'ECC 4:9', 'COL 3:13', '1KI 8:56', 'HEB 13:8', 'JOL 2:13', 'PSA 68:19',
  'JHN 3:16', 'PSA 91:1', 'JHN 10:11', 'PSA 42:11', 'PHP 2:5',
  // March
  'PSA 40:1', 'MAT 4:19', 'JAS 1:22', 'PSA 61:2', '2CO 4:18', 'JAS 1:5',
  'PSA 92:1', 'MAT 7:7', 'JHN 1:14', 'PSA 56:3', 'LUK 15:7', 'PSA 27:4',
  'MAT 6:33', 'JHN 11:25', 'LEV 19:18', 'PSA 55:22', 'ISA 30:15', 'PSA 25:4',
  'HEB 4:12', 'PSA 32:8', 'PRO 10:12', 'PSA 23:4', 'JER 29:13', 'PSA 100:5',
  '3JN 1:2', 'HAB 2:14', 'JOB 1:21', 'PSA 33:12', 'JER 17:7', 'PRO 18:24',
  'PSA 19:14',
  // April
  '1SA 16:7', 'PSA 1:2', 'PRO 18:10', 'ISA 30:21', 'JER 31:3', 'PSA 18:2',
  'NUM 6:24', '1PE 4:8', 'PSA 5:3', '2CO 5:17', '1PE 4:10', 'SNG 2:4',
  'PSA 91:11', '2CH 7:14', 'PSA 112:7', 'MRK 9:23', 'JHN 10:27', 'PSA 84:11',
  'ECC 12:13', 'EZK 36:26', 'DEU 31:8', 'PRO 19:21', 'JHN 14:2', 'LUK 1:46',
  'ROM 6:23', 'EXO 14:14', 'ISA 9:6', 'PSA 118:24', 'ROM 5:8', 'PSA 119:105',
  // May
  'JAS 1:2', '1PE 1:3', 'LUK 6:38', 'JHN 8:32', 'PSA 34:18', 'DEU 7:9',
  '1CH 29:11', 'PSA 121:1', 'ZEP 3:17', '1PE 5:7', 'PRO 3:9', 'PSA 34:8',
  'ISA 41:13', 'EPH 1:7', 'MAT 6:34', 'JOB 12:10', 'MAT 5:3', 'GEN 28:15',
  'ROM 8:31', 'ECC 3:11', 'ROM 3:23', 'COL 2:6', 'GAL 5:1', 'PSA 37:7',
  'AMO 5:24', 'EPH 2:10', 'PSA 95:1', 'MAT 5:6', 'JOB 42:2', 'ISA 26:3',
  'PSA 113:3',
  // June
  '1JN 4:8', '2SA 22:31', '2CO 5:7', 'REV 1:8', 'PSA 28:7', 'PRO 15:1',
  'ZEC 4:6', 'PSA 34:4', 'ISA 53:5', 'GEN 15:6', 'PSA 46:10', 'DEU 31:6',
  'EXO 20:12', 'PSA 42:1', 'PHP 1:21', 'RUT 1:16', 'LUK 11:9', 'PSA 62:1',
  'LUK 1:37', 'ROM 8:18', 'EZR 7:10', 'PSA 63:3', 'LUK 19:10', '1CO 15:58',
  'PSA 29:11', '2JN 1:6', 'MAT 6:26', 'EST 4:14', 'MAT 5:44', 'PSA 90:2',
  // July
  'COL 1:17', 'PSA 25:5', 'PRO 14:26', 'DAN 12:3', 'ISA 40:8', '1CH 16:11',
  '1CO 13:7', 'PRO 16:3', 'PSA 1:1', 'MAT 6:21', '1CH 16:34', 'PHP 4:6',
  'ROM 8:39', 'PRO 9:10', 'MAT 28:20', 'TIT 2:11', 'PHM 1:7', 'JER 32:17',
  'PSA 31:24', '2PE 3:9', 'HEB 10:23', 'PSA 51:10', '2CO 1:3', 'MAT 5:14',
  'JER 33:3', 'JHN 1:1', 'EXO 15:2', 'HEB 12:1', 'JHN 1:5', '1TI 1:15',
  '2SA 22:2',
  // August
  'PSA 8:3', '1PE 2:9', 'PHP 3:14', 'ISA 43:1', 'DEU 8:3', 'MRK 10:27',
  'ECC 3:1', 'REV 4:11', '1JN 1:5', 'GEN 1:1', 'DEU 33:27', 'GEN 2:7',
  'JHN 13:34', '2CH 16:9', 'PSA 86:5', 'EPH 2:8', 'MAL 3:10', 'PSA 37:4',
  'JOS 1:9', 'PSA 57:10', 'PRO 11:25', 'JHN 10:10', 'PSA 19:1', 'JER 29:11',
  '1CO 2:9', '1JN 4:19', '2TH 3:3', 'PHP 2:3', 'PSA 91:2', '2PE 1:3',
  '1TH 5:17',
  // September
  'PSA 103:2', 'EPH 6:10', 'PRO 16:9', 'GAL 5:13', 'MAT 5:4', 'MIC 7:7',
  'DAN 2:20', 'PSA 96:1', '1JN 3:18', 'MAT 6:6', 'COL 3:2', 'PHP 3:13',
  'ISA 54:10', 'LUK 6:31', 'NUM 6:26', 'ISA 41:10', 'ROM 8:28', 'JHN 3:17',
  'ACT 1:8', 'PRO 17:22', 'PSA 71:5', 'NAM 1:7', 'ACT 4:12', 'EPH 3:20',
  '2TI 3:16', 'PSA 27:14', 'NUM 6:25', 'GEN 9:13', 'PRO 22:6', 'ISA 26:4',
  // October
  'PSA 73:26', 'LUK 2:14', '1JN 3:1', 'ISA 43:2', 'ROM 15:13', '1JN 1:7',
  'MAT 5:16', 'JAS 1:12', '2CO 3:17', 'GAL 6:2', 'JHN 14:27', 'PSA 8:1',
  '2TI 2:15', 'JHN 14:1', 'PSA 107:1', 'JHN 6:35', 'PSA 103:1', 'REV 21:4',
  'ROM 10:9', 'JOS 1:8', 'PSA 16:8', 'JUD 1:24', 'EPH 4:32', '1TI 6:6',
  'ROM 8:38', 'HEB 11:6', 'JHN 13:35', 'GAL 5:23', '1JN 4:7', 'PRO 17:17',
  'ROM 10:17',
  // November
  'JAS 1:17', 'MRK 12:30', 'ROM 5:1', 'JAS 4:7', 'PSA 1:3', 'ROM 12:2',
  '2CO 9:7', 'PHP 4:13', 'MAT 5:8', 'PSA 23:1', 'MRK 11:24', 'JHN 1:12',
  'HAB 3:18', 'HAG 2:4', 'EXO 20:3', 'ISA 43:19', 'EPH 5:2', 'PSA 23:6',
  'JHN 15:5', '1PE 3:15', 'ISA 6:8', '1CO 15:57', 'GAL 2:20', 'PSA 16:11',
  'LAM 3:25', 'NEH 8:10', 'HEB 11:1', 'REV 3:20', 'MAT 5:9', 'MIC 6:8',
  // December
  'HOS 6:3', 'PRO 12:25', 'MAT 5:7', 'PSA 90:12', 'ISA 49:16', '1JN 1:9',
  'GEN 12:2', 'JHN 8:12', 'PSA 46:1', 'ISA 40:31', 'PSA 139:14', 'JOB 19:25',
  '1TH 5:16', 'GEN 1:27', 'PRO 3:6', 'LUK 12:34', 'PHP 1:6', 'ACT 16:31',
  '2CO 4:16', 'EPH 4:2', 'MRK 10:45', 'GAL 5:22', '1TI 4:12', 'COL 3:23',
  'LUK 2:10', 'ROM 8:1', 'HEB 10:24', 'PSA 100:4', 'ROM 1:16', 'ISA 55:8',
  'PSA 4:8',
] as const

export const dailyVerses: readonly DailyVerse[] = references.map((reference) => {
  const [, bookId, chapter, verse] = /^(\w+) (\d+):(\d+)$/.exec(reference)!
  return { bookId: bookId as BookId, chapter: Number(chapter), verse: Number(verse) }
})

/** The verse for a calendar day: the same all day, and on that date every year. */
export function verseForDate(date: Date): DailyVerse {
  // Day of the year counted as in a leap year, so 1 March is always day 60 (2000 was a leap year).
  const day = (Date.UTC(2000, date.getMonth(), date.getDate()) - Date.UTC(2000, 0, 1)) / 86_400_000
  return dailyVerses[day]!
}
