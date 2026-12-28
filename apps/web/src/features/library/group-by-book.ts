import { books, type BookId } from '../bible/books.ts'
import type { VerseRef } from '../../db/database'

const position = new Map<string, number>(books.map((book, index) => [book.id, index]))

export type BookGroup<T> = { bookId: BookId; items: T[] }

/** Saved verses grouped by book in Bible order (Genesis first), each book's verses by chapter, then verse. */
export function groupByBook<T extends VerseRef>(items: readonly T[]): BookGroup<T>[] {
  const sorted = [...items].sort(
    (a, b) => (position.get(a.bookId) ?? 99) - (position.get(b.bookId) ?? 99) || a.chapter - b.chapter || a.verse - b.verse,
  )
  const groups: BookGroup<T>[] = []
  for (const item of sorted) {
    const last = groups.at(-1)
    if (last?.bookId === item.bookId) last.items.push(item)
    else groups.push({ bookId: item.bookId, items: [item] })
  }
  return groups
}
