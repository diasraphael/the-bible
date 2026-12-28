import { books, type Book, type BookId } from './books.ts'

/** A chapter of a book, as used in reader URLs and chapter navigation. */
export type ChapterRef = { bookId: BookId; chapter: number }

const byId = new Map<string, Book & { index: number }>(books.map((book, index) => [book.id, { ...book, index }]))

export function getBook(bookId: BookId): Book {
  return byId.get(bookId)!
}

/** The book id in a URL segment (`jhn`, `JHN`), or null if it is not one of the 66 books. */
export function parseBookId(segment: string | undefined): BookId | null {
  const id = segment?.toUpperCase()
  return id && byId.has(id) ? (id as BookId) : null
}

/** A valid chapter reference from URL segments, or null. */
export function parseChapterRef(book: string | undefined, chapter: string | undefined): ChapterRef | null {
  const bookId = parseBookId(book)
  const n = Number(chapter)
  if (!bookId || !Number.isInteger(n) || n < 1 || n > getBook(bookId).chapters) return null
  return { bookId, chapter: n }
}

export function readerPath(translationId: string, { bookId, chapter }: ChapterRef): string {
  return `/read/${translationId}/${bookId.toLowerCase()}/${chapter}`
}

/** The chapter after this one, continuing into the next book. Null after Revelation 22. */
export function nextChapter({ bookId, chapter }: ChapterRef): ChapterRef | null {
  const book = byId.get(bookId)!
  if (chapter < book.chapters) return { bookId, chapter: chapter + 1 }
  const next = books[book.index + 1]
  return next ? { bookId: next.id, chapter: 1 } : null
}

/** The chapter before this one, going back into the previous book. Null before Genesis 1. */
export function previousChapter({ bookId, chapter }: ChapterRef): ChapterRef | null {
  if (chapter > 1) return { bookId, chapter: chapter - 1 }
  const previous = books[byId.get(bookId)!.index - 1]
  return previous ? { bookId: previous.id, chapter: previous.chapters } : null
}

/** A translation's own book names (Tamil and other non-English translations). */
export type BookNames = Partial<Record<BookId, string>>

/** The book's name in a translation's language, or in English. */
export function bookName(bookId: BookId, names?: BookNames): string {
  return names?.[bookId] ?? getBook(bookId).name
}

/** "Genesis 1", but "Psalm 23" for a single psalm. With `names`, in the translation's language. */
export function chapterTitle({ bookId, chapter }: ChapterRef, names?: BookNames): string {
  const own = names?.[bookId]
  return `${own ?? (bookId === 'PSA' ? 'Psalm' : getBook(bookId).name)} ${chapter}`
}

/** "John 3:16", "Psalm 23:4". */
export function verseTitle(ref: ChapterRef & { verse: number; through?: number }, names?: BookNames): string {
  const range = ref.through && ref.through > ref.verse ? `–${ref.through}` : ''
  return `${chapterTitle(ref, names)}:${ref.verse}${range}`
}

/**
 * Several verses of one chapter, in order, runs joined: "Genesis 5:1–3, 5, 7–8". One verse is
 * just its title.
 */
export function versesTitle(ref: ChapterRef, verses: readonly number[], names?: BookNames): string {
  const runs = verseRuns(verses).map(([first, last]) => (last > first ? `${first}–${last}` : `${first}`))
  return `${chapterTitle(ref, names)}:${runs.join(', ')}`
}

/** Sorted verse numbers as runs of neighbours: [1, 2, 3, 5] → [[1, 3], [5, 5]]. */
export function verseRuns(verses: readonly number[]): [number, number][] {
  const runs: [number, number][] = []
  for (const verse of [...new Set(verses)].sort((a, b) => a - b)) {
    const last = runs.at(-1)
    if (last && verse === last[1] + 1) last[1] = verse
    else runs.push([verse, verse])
  }
  return runs
}

/**
 * A passage: "John 3:16", "Proverbs 8:22–30", "Genesis 1:31–2:3", or across books
 * "Leviticus 27:34–Numbers 1:1".
 */
export function passageTitle(start: ChapterRef & { verse: number }, end?: ChapterRef & { verse: number }, names?: BookNames): string {
  if (!end) return verseTitle(start, names)
  if (end.bookId !== start.bookId) return `${verseTitle(start, names)}–${verseTitle(end, names)}`
  if (end.chapter !== start.chapter) return `${verseTitle(start, names)}–${end.chapter}:${end.verse}`
  return verseTitle({ ...start, through: end.verse }, names)
}
