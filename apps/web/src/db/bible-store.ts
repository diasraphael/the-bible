import { Dexie } from 'dexie'
import type { BookId } from '../features/bible/books.ts'
import type { TranslationFile, TranslationManifest } from '../features/bible/types.ts'
import { versesOf } from '../features/bible/verses.ts'
import { db, type ChapterRecord, type TranslationRecord, type VerseRecord, type VerseRef } from './database.ts'

/**
 * Store a whole translation in one transaction: formatted chapters, plain verses and the
 * translation record. Replaces any earlier copy, so either the new text is fully stored or
 * the old state is kept.
 */
export async function storeTranslation(entry: TranslationManifest, version: string, file: TranslationFile) {
  if (file.id !== entry.id) throw new Error(`Translation file is "${file.id}", expected "${entry.id}"`)
  const chapters: ChapterRecord[] = []
  const verses: VerseRecord[] = []
  for (const book of file.books) {
    for (const chapter of book.chapters) {
      chapters.push({ translationId: file.id, bookId: book.id, chapter: chapter.n, blocks: chapter.blocks })
      for (const verse of versesOf(chapter)) {
        verses.push({ translationId: file.id, bookId: book.id, chapter: chapter.n, verse: verse.n, text: verse.text })
      }
    }
  }
  await db.transaction('rw', db.translations, db.chapters, db.verses, async () => {
    await deleteText(file.id)
    await db.chapters.bulkPut(chapters)
    await db.verses.bulkPut(verses)
    await db.translations.put({
      id: entry.id,
      name: entry.name,
      abbreviation: entry.abbreviation,
      status: 'downloaded',
      downloadedAt: Date.now(),
      bytes: entry.bytes,
      version,
      language: entry.language,
      ...(entry.attribution ? { attribution: entry.attribution } : {}),
      ...(entry.licenseUrl ? { licenseUrl: entry.licenseUrl } : {}),
      ...(entry.sourceUrl ? { sourceUrl: entry.sourceUrl } : {}),
      ...(entry.bookNames ? { bookNames: entry.bookNames } : {}),
    })
  })
}

/** Remove a translation and its text. User data is kept: it is not tied to a translation. */
export async function deleteTranslation(translationId: string) {
  await db.transaction('rw', db.translations, db.chapters, db.verses, async () => {
    await deleteText(translationId)
    await db.translations.delete(translationId)
  })
}

function deleteText(translationId: string) {
  return Promise.all([
    db.chapters.where('[translationId+bookId+chapter]').between([translationId], [translationId, Dexie.maxKey]).delete(),
    db.verses.where('[translationId+bookId+chapter+verse]').between([translationId], [translationId, Dexie.maxKey]).delete(),
  ])
}

export function listTranslations(): Promise<TranslationRecord[]> {
  return db.translations.toArray()
}

export function getTranslation(translationId: string): Promise<TranslationRecord | undefined> {
  return db.translations.get(translationId)
}

export function getChapter(translationId: string, bookId: BookId, chapter: number): Promise<ChapterRecord | undefined> {
  return db.chapters.get([translationId, bookId, chapter])
}

/** Plain verses of a chapter, in order. */
export function getChapterVerses(translationId: string, bookId: BookId, chapter: number): Promise<VerseRecord[]> {
  return db.verses
    .where('[translationId+bookId+chapter+verse]')
    .between([translationId, bookId, chapter, Dexie.minKey], [translationId, bookId, chapter, Dexie.maxKey])
    .toArray()
}

export function getVerse(translationId: string, ref: VerseRef): Promise<VerseRecord | undefined> {
  return db.verses.get([translationId, ref.bookId, ref.chapter, ref.verse])
}

/** Several verses at once, in the order asked for (undefined where a verse is missing). */
export function getVerses(translationId: string, refs: VerseRef[]): Promise<(VerseRecord | undefined)[]> {
  return db.verses.bulkGet(refs.map((ref) => [translationId, ref.bookId, ref.chapter, ref.verse] as const))
}
