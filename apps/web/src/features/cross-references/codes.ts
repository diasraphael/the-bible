import { books, type BookId } from '../bible/books.ts'

/**
 * A verse as one number, `book × 1,000,000 + chapter × 1,000 + verse` (book counted from 1 in
 * canon order), so Genesis 1:1 is 1001001 and Revelation 22:21 is 66022021. Cross references are
 * stored this way: compact, and the same in every translation (KJV versification).
 */
export type VerseCode = number

export type VerseRef = { bookId: BookId; chapter: number; verse: number }

/** A cross reference: one verse, or a passage that may run into the next chapter. */
export type CrossReference = { start: VerseRef; end?: VerseRef }

const bookIndex = new Map<string, number>(books.map((book, i) => [book.id, i + 1]))

export function encodeVerse({ bookId, chapter, verse }: VerseRef): VerseCode {
  const index = bookIndex.get(bookId)
  if (!index) throw new Error(`Unknown book ${bookId}`)
  return index * 1_000_000 + chapter * 1000 + verse
}

export function decodeVerse(code: VerseCode): VerseRef {
  const book = books[Math.floor(code / 1_000_000) - 1]
  if (!book) throw new Error(`Not a verse code: ${code}`)
  return { bookId: book.id as BookId, chapter: Math.floor(code / 1000) % 1000, verse: code % 1000 }
}

/**
 * One verse's cross references, strongest first: each a verse code, and a passage as its first
 * verse followed by its last verse negated (`[19001001, 20008022, -20008030]` is Psalm 1:1 and
 * Proverbs 8:22-30).
 */
export function encodeReferences(references: CrossReference[]): number[] {
  return references.flatMap(({ start, end }) => (end ? [encodeVerse(start), -encodeVerse(end)] : [encodeVerse(start)]))
}

export function decodeReferences(codes: readonly number[]): CrossReference[] {
  const references: CrossReference[] = []
  for (const code of codes) {
    const last = references.at(-1)
    if (code < 0 && last && !last.end) last.end = decodeVerse(-code)
    else if (code > 0) references.push({ start: decodeVerse(code) })
    else throw new Error(`Bad cross reference list: ${codes.join(',')}`)
  }
  return references
}
