import { Dexie, type EntityTable } from 'dexie'
import type { BookId } from '../features/bible/books.ts'
import {
  db,
  type BookmarkRecord,
  type HighlightColor,
  type HighlightRecord,
  type NoteRecord,
  type ReadingProgressRecord,
  type VerseRef,
} from './database.ts'

/**
 * User data: reading progress, highlights, bookmarks, notes and settings.
 *
 * Highlights, bookmarks and notes are one per verse. Removing one only sets `deletedAt`, and
 * adding it again revives the same record (same `id`), so a later sync sees one record per verse.
 */

type VerseRecordBase = VerseRef & { id: string; updatedAt: number; deletedAt: number | null }

const verseIndex = '[bookId+chapter+verse]'
const live = <T extends { deletedAt: number | null }>(record: T | undefined) => (record && record.deletedAt === null ? record : undefined)

async function upsertForVerse<T extends VerseRecordBase>(
  table: EntityTable<T, 'id'>,
  ref: VerseRef,
  fields: Omit<T, keyof VerseRecordBase>,
): Promise<T> {
  return db.transaction('rw', table, async () => {
    const existing = await findForVerse(table, ref)
    const record = {
      ...fields,
      bookId: ref.bookId,
      chapter: ref.chapter,
      verse: ref.verse,
      id: existing?.id ?? crypto.randomUUID(),
      updatedAt: Date.now(),
      deletedAt: null,
    } as T
    await table.put(record)
    return record
  })
}

async function softDeleteForVerse<T extends VerseRecordBase>(table: EntityTable<T, 'id'>, ref: VerseRef) {
  await db.transaction('rw', table, async () => {
    const existing = await findForVerse(table, ref)
    if (!live(existing)) return
    const now = Date.now()
    await table.put({ ...existing!, updatedAt: now, deletedAt: now })
  })
}

function findForVerse<T extends VerseRecordBase>(table: EntityTable<T, 'id'>, ref: VerseRef): Promise<T | undefined> {
  return table.where(verseIndex).equals([ref.bookId, ref.chapter, ref.verse]).first()
}

/** Live records of one chapter, in verse order. */
async function forChapter<T extends VerseRecordBase>(table: EntityTable<T, 'id'>, bookId: BookId, chapter: number): Promise<T[]> {
  const records = await table.where(verseIndex).between([bookId, chapter, Dexie.minKey], [bookId, chapter, Dexie.maxKey]).toArray()
  return records.filter((record) => record.deletedAt === null)
}

/** Live records, most recently changed first. */
async function newestFirst<T extends VerseRecordBase>(table: EntityTable<T, 'id'>): Promise<T[]> {
  const records = await table.toArray()
  return records.filter((record) => record.deletedAt === null).sort((a, b) => b.updatedAt - a.updatedAt)
}

// Highlights

export function saveHighlight(ref: VerseRef, color: HighlightColor): Promise<HighlightRecord> {
  return upsertForVerse(db.highlights, ref, { color })
}

export function removeHighlight(ref: VerseRef): Promise<void> {
  return softDeleteForVerse(db.highlights, ref)
}

export function getChapterHighlights(bookId: BookId, chapter: number): Promise<HighlightRecord[]> {
  return forChapter(db.highlights, bookId, chapter)
}

export async function getHighlight(ref: VerseRef): Promise<HighlightRecord | undefined> {
  return live(await findForVerse(db.highlights, ref))
}

export function listHighlights(): Promise<HighlightRecord[]> {
  return newestFirst(db.highlights)
}

// Bookmarks

export function saveBookmark(ref: VerseRef): Promise<BookmarkRecord> {
  return upsertForVerse(db.bookmarks, ref, {})
}

export function removeBookmark(ref: VerseRef): Promise<void> {
  return softDeleteForVerse(db.bookmarks, ref)
}

export function getChapterBookmarks(bookId: BookId, chapter: number): Promise<BookmarkRecord[]> {
  return forChapter(db.bookmarks, bookId, chapter)
}

export async function getBookmark(ref: VerseRef): Promise<BookmarkRecord | undefined> {
  return live(await findForVerse(db.bookmarks, ref))
}

export function listBookmarks(): Promise<BookmarkRecord[]> {
  return newestFirst(db.bookmarks)
}

// Notes

/** Save the note for a verse. An empty note removes it. */
export async function saveNote(ref: VerseRef, body: string): Promise<NoteRecord | undefined> {
  if (!body.trim()) {
    await removeNote(ref)
    return undefined
  }
  return upsertForVerse(db.notes, ref, { body })
}

export function removeNote(ref: VerseRef): Promise<void> {
  return softDeleteForVerse(db.notes, ref)
}

export async function getNote(ref: VerseRef): Promise<NoteRecord | undefined> {
  return live(await findForVerse(db.notes, ref))
}

export function getChapterNotes(bookId: BookId, chapter: number): Promise<NoteRecord[]> {
  return forChapter(db.notes, bookId, chapter)
}

export function listNotes(): Promise<NoteRecord[]> {
  return newestFirst(db.notes)
}

// Reading progress

/** Remember where the user is reading. One position per translation. */
export function saveReadingProgress(translationId: string, ref: VerseRef): Promise<ReadingProgressRecord> {
  return db.transaction('rw', db.readingProgress, async () => {
    const existing = await db.readingProgress.where('translationId').equals(translationId).first()
    const record: ReadingProgressRecord = {
      id: existing?.id ?? crypto.randomUUID(),
      translationId,
      bookId: ref.bookId,
      chapter: ref.chapter,
      verse: ref.verse,
      updatedAt: Date.now(),
      deletedAt: null,
    }
    await db.readingProgress.put(record)
    return record
  })
}

/** The most recent reading position, in any translation, for "Continue reading". */
export async function getLastReadingProgress(): Promise<ReadingProgressRecord | undefined> {
  const records = await db.readingProgress.orderBy('updatedAt').reverse().toArray()
  return records.find((record) => record.deletedAt === null)
}

// Settings

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const record = await db.settings.get(key)
  return record ? (record.value as T) : fallback
}

export async function setSetting<T>(key: string, value: T): Promise<void> {
  await db.settings.put({ key, value })
}
