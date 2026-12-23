import type { TranslationFile, TranslationManifest } from '../bible/types.ts'
import { versesOf } from '../bible/verses.ts'

/**
 * Check a downloaded translation against its manifest entry: same books in the same order,
 * and the same chapter and verse counts per book. Returns the problems found (empty when valid).
 */
export function validateTranslation(file: unknown, entry: TranslationManifest): string[] {
  if (!isTranslationFile(file)) return ['Not a translation file']
  if (file.id !== entry.id) return [`File is "${file.id}", expected "${entry.id}"`]
  if (file.books.length !== entry.books.length) {
    return [`Expected ${entry.books.length} books, found ${file.books.length}`]
  }
  const problems: string[] = []
  let verseTotal = 0
  entry.books.forEach((expected, index) => {
    const book = file.books[index]!
    if (book.id !== expected.id) {
      problems.push(`Book ${index + 1} is ${book.id}, expected ${expected.id}`)
      return
    }
    if (book.chapters.length !== expected.chapters) {
      problems.push(`${book.id}: expected ${expected.chapters} chapters, found ${book.chapters.length}`)
    }
    const verses = book.chapters.reduce((sum, chapter) => sum + versesOf(chapter).length, 0)
    if (verses !== expected.verses) problems.push(`${book.id}: expected ${expected.verses} verses, found ${verses}`)
    verseTotal += verses
  })
  if (problems.length === 0 && verseTotal !== entry.verseCount) {
    problems.push(`Expected ${entry.verseCount} verses, found ${verseTotal}`)
  }
  return problems
}

function isTranslationFile(value: unknown): value is TranslationFile {
  if (!value || typeof value !== 'object') return false
  const file = value as Partial<TranslationFile>
  return (
    typeof file.id === 'string' &&
    Array.isArray(file.books) &&
    file.books.every((book) => book && typeof book.id === 'string' && Array.isArray(book.chapters))
  )
}
