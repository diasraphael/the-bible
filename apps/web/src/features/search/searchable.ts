import { Dexie } from 'dexie'
import { db, type TranslationRecord, type VerseRecord } from '../../db/database'
import { books } from '../bible/books'
import { prepare, type PreparedTranslation } from './text-search'

/**
 * A translation's verses, read from the database once and kept in memory for searching.
 * Keyed by version, so a translation that is removed and downloaded again is read afresh.
 */
const cache = new Map<string, Promise<PreparedTranslation>>()

export function loadSearchable(translation: TranslationRecord): Promise<PreparedTranslation> {
  const key = `${translation.id}@${translation.version}@${translation.downloadedAt}`
  let entry = cache.get(key)
  if (!entry) {
    // Keep only one translation in memory (about 10 MB with the word lists).
    cache.clear()
    entry = db.verses
      .where('[translationId+bookId+chapter+verse]')
      .between([translation.id], [translation.id, Dexie.maxKey])
      .toArray()
      .then((verses) => prepare(verses.sort(bibleOrder)))
    entry.catch(() => cache.delete(key))
    cache.set(key, entry)
  }
  return entry
}

const bookIndex = new Map<string, number>(books.map((book, index) => [book.id, index]))

/** The database sorts by book id ("1CH" before "GEN"); results should follow the Bible. */
function bibleOrder(a: VerseRecord, b: VerseRecord): number {
  return bookIndex.get(a.bookId)! - bookIndex.get(b.bookId)! || a.chapter - b.chapter || a.verse - b.verse
}
