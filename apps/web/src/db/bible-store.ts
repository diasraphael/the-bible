import { Dexie } from 'dexie'
import type { BookId } from '../features/bible/books.ts'
import type { Manifest, TranslationFile, TranslationManifest } from '../features/bible/types.ts'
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
      status: 'downloaded',
      downloadedAt: Date.now(),
      bytes: entry.bytes,
      version,
      textHash: entry.textHash,
      ...detailsOf(entry),
    })
  })
}

/** What a translation record keeps from its manifest entry, apart from the text itself. */
function detailsOf(entry: TranslationManifest) {
  return {
    name: entry.name,
    abbreviation: entry.abbreviation,
    language: entry.language,
    ...(entry.attribution ? { attribution: entry.attribution } : {}),
    ...(entry.licenseUrl ? { licenseUrl: entry.licenseUrl } : {}),
    ...(entry.sourceUrl ? { sourceUrl: entry.sourceUrl } : {}),
    ...(entry.bookNames ? { bookNames: entry.bookNames } : {}),
    ...(entry.cover ? { cover: entry.cover } : {}),
  }
}

const detailKeys = ['name', 'abbreviation', 'language', 'attribution', 'licenseUrl', 'sourceUrl', 'bookNames', 'cover'] as const

/**
 * Bring downloaded translations up to date with a newer manifest, without downloading them
 * again: names, credit lines, links and book names. Text changes need a new download (see
 * hasNewerText). Translations stored before `textHash` was kept get it when they came from
 * the same build, which has the same text.
 */
export async function applyManifest(manifest: Manifest): Promise<void> {
  await db.transaction('rw', db.translations, async () => {
    for (const record of await db.translations.toArray()) {
      const entry = manifest.translations.find((t) => t.id === record.id)
      if (!entry) continue
      const next: TranslationRecord = { ...record }
      for (const key of detailKeys) delete next[key]
      Object.assign(next, detailsOf(entry))
      if (!next.textHash && record.version === manifest.generatedFrom) next.textHash = entry.textHash
      if (JSON.stringify(next) !== JSON.stringify(record)) await db.translations.put(next)
    }
  })
}

/** Whether the manifest has a different text than the one on the device. */
export function hasNewerText(record: TranslationRecord, entry: TranslationManifest | undefined): boolean {
  return Boolean(entry && record.textHash && record.textHash !== entry.textHash)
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
