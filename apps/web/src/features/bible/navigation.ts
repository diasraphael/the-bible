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

/** "Genesis 1", but "Psalm 23" for a single psalm. */
export function chapterTitle({ bookId, chapter }: ChapterRef): string {
  return `${bookId === 'PSA' ? 'Psalm' : getBook(bookId).name} ${chapter}`
}

/** "John 3:16", "Psalm 23:4". */
export function verseTitle(ref: ChapterRef & { verse: number }): string {
  return `${chapterTitle(ref)}:${ref.verse}`
}
