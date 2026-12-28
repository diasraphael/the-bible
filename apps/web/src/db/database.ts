import { Dexie, type EntityTable, type Table } from 'dexie'
import type { BookId } from '../features/bible/books.ts'
import type { BibleCoverDetails, Block } from '../features/bible/types.ts'
import type { BookNames } from '../features/bible/navigation.ts'

/**
 * The on-device database (IndexedDB through Dexie). Screens never use it directly:
 * they go through the functions in `bible-store.ts` and `user-store.ts`.
 *
 * Bible text is read-only and replaced as a whole per translation. User data
 * (progress, highlights, bookmarks, notes) is sync-ready: a UUID `id`, `updatedAt`, and
 * `deletedAt` for soft delete, so last-write-wins sync can be added later without migrating.
 */

/** Epoch milliseconds. */
export type Timestamp = number

export type TranslationRecord = {
  id: string
  name: string
  abbreviation: string
  /**
   * Always `downloaded`: a translation is stored in one transaction only after its whole file
   * has arrived and passed validation, so there is no partial state to record.
   */
  status: 'downloaded'
  downloadedAt: Timestamp
  /** Size of the downloaded file, shown in the You tab even when offline. */
  bytes: number
  /** `generatedFrom` hash of the manifest the text came from. */
  version: string
  /**
   * The manifest's `textHash` for the stored text: a different one in a newer manifest means
   * an updated text. Missing on translations stored before it was kept.
   */
  textHash?: string
  /** BCP 47 language of the text (`en`, `ta`). Missing on translations stored before it was kept. */
  language?: string
  /** Credit line the license asks for, shown under each chapter (see TranslationManifest). */
  attribution?: string
  licenseUrl?: string
  sourceUrl?: string
  /** Book names in the translation's language, for translations not in English. */
  bookNames?: BookNames
  /** Its cover's title and year, so the cover looks the same offline. */
  cover?: BibleCoverDetails
}

/** Formatted chapter text, for the reader. */
export type ChapterRecord = {
  translationId: string
  bookId: BookId
  chapter: number
  blocks: Block[]
}

/** Plain verse text, for search, copy and compare. */
export type VerseRecord = {
  translationId: string
  bookId: BookId
  chapter: number
  verse: number
  text: string
}

/** Where a piece of user data points. Not tied to a translation, so it follows the user across translations. */
export type VerseRef = { bookId: BookId; chapter: number; verse: number }

/**
 * `dirty`: changed on this device and not yet sent to the account (see sync/sync.ts). Not
 * indexed: the tables hold one record per verse at most, and sync reads them whole.
 */
type SyncFields = { id: string; updatedAt: Timestamp; deletedAt: Timestamp | null; dirty?: 1 }

/** Last reading position, one per translation. */
export type ReadingProgressRecord = SyncFields & VerseRef & { translationId: string }

export const highlightColors = ['yellow', 'green', 'blue', 'pink'] as const
export type HighlightColor = (typeof highlightColors)[number]

export type HighlightRecord = SyncFields & VerseRef & { color: HighlightColor }
export type BookmarkRecord = SyncFields & VerseRef
export type NoteRecord = SyncFields & VerseRef & { body: string }

export type SettingRecord = { key: string; value: unknown }

/** One verse's cross references, strongest first, as verse codes (see cross-references/codes.ts). */
export type CrossReferenceRecord = { code: number; refs: number[] }

/** What is on the device of the cross references download (kept in `settings`). */
export type CrossReferencesInfo = {
  textHash: string
  bytes: number
  verses: number
  references: number
  attribution: string
  licenseUrl: string
  sourceUrl: string
  downloadedAt: Timestamp
}

/** One verse's original words in order: `[Strong's key, the KJV's English for it]`. */
export type OriginalWordsRecord = { code: number; words: [key: string, english: string][] }

/** A Strong's dictionary entry: `[word, transliteration, meaning, KJV renderings]`. */
export type LexiconRecord = { key: string; entry: [lemma: string, transliteration: string, meaning: string, kjv: string] }

/** What is on the device of the original words download (kept in `settings`). */
export type WordStudyInfo = {
  textHash: string
  bytes: number
  verses: number
  words: number
  attribution: string
  licenseUrl: string
  sourceUrl: string
  downloadedAt: Timestamp
}

/** An Easton's Bible Dictionary entry, by its lookup key (see study/dictionary-key.ts). */
export type DictionaryRecord = { key: string; entry: [title: string, paragraphs: string[]] }

/** What is on the device of the dictionary download (kept in `settings`). */
export type DictionaryInfo = {
  textHash: string
  bytes: number
  entries: number
  attribution: string
  licenseUrl: string
  sourceUrl: string
  downloadedAt: Timestamp
}

export type BibleDatabase = Dexie & {
  translations: EntityTable<TranslationRecord, 'id'>
  chapters: Table<ChapterRecord, [translationId: string, bookId: BookId, chapter: number]>
  verses: Table<VerseRecord, [translationId: string, bookId: BookId, chapter: number, verse: number]>
  readingProgress: EntityTable<ReadingProgressRecord, 'id'>
  highlights: EntityTable<HighlightRecord, 'id'>
  bookmarks: EntityTable<BookmarkRecord, 'id'>
  notes: EntityTable<NoteRecord, 'id'>
  settings: EntityTable<SettingRecord, 'key'>
  crossReferences: EntityTable<CrossReferenceRecord, 'code'>
  originalWords: EntityTable<OriginalWordsRecord, 'code'>
  lexicon: EntityTable<LexiconRecord, 'key'>
  dictionary: EntityTable<DictionaryRecord, 'key'>
}

export const db = new Dexie('the-bible') as BibleDatabase

// First entry is the primary key; `&` marks a unique index. One highlight, bookmark and note per verse.
db.version(1).stores({
  translations: 'id',
  chapters: '[translationId+bookId+chapter]',
  verses: '[translationId+bookId+chapter+verse]',
  readingProgress: 'id, &translationId, updatedAt',
  highlights: 'id, &[bookId+chapter+verse]',
  bookmarks: 'id, &[bookId+chapter+verse], updatedAt',
  notes: 'id, &[bookId+chapter+verse], updatedAt',
  settings: 'key',
})

// Cross references: a separate download, used with any translation.
db.version(2).stores({
  crossReferences: 'code',
})

// Original words (Hebrew and Greek, with Strong's dictionary): a separate download, used with any translation.
db.version(3).stores({
  originalWords: 'code',
  lexicon: 'key',
})

// Easton's Bible Dictionary: a separate download, for the meanings of words.
db.version(4).stores({
  dictionary: 'key',
})
