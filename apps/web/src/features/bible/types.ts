import type { BookId } from './books.ts'

/**
 * Shape of the generated Bible files: one file per translation (public/bibles/<translation>.json).
 * Short keys keep the file small, since users download the whole translation at once.
 *
 * A chapter is a list of blocks (paragraphs, poetry lines, headings). A verse is not
 * a block: it starts at a `{ v }` marker inside a block and runs until the next marker,
 * so one verse can span several poetry lines or paragraphs.
 */

/** p paragraph, q1-q3 poetry (indent level), li list item, d psalm superscription,
 *  s section heading, sp speaker label, b blank line / stanza break. */
export type BlockKind = 'p' | 'q1' | 'q2' | 'q3' | 'li' | 'd' | 's' | 'sp' | 'b'

/** Styled text. `i` italic (words added by the translators), `wj` words of Jesus. */
export type TextRun = { t: string; i?: 1; wj?: 1 }

/**
 * Start of verse `v`. `to`: the last number of a combined verse ("3-5" in the source), whose text
 * is under its first number; the numbers it covers follow as empty verses, so every translation
 * numbers its verses alike.
 */
export type VerseMark = { v: number; to?: number }

/** Plain strings are unstyled text. */
export type Inline = string | TextRun | VerseMark

export type Block = { k: BlockKind; c: Inline[] }

export type Chapter = { n: number; blocks: Block[] }

export type BookFile = { id: BookId; chapters: Chapter[] }

/** Contents of `public/bibles/<translation>.json`. */
export type TranslationFile = { id: string; books: BookFile[] }

/** Entry in `public/bibles/manifest.json`. */
/** A Bible's cover, drawn by the app: a short title in its own script, as on a spine (the name when missing), and its year. */
export type BibleCoverDetails = { title?: string; year: number }

export type TranslationManifest = {
  id: string
  abbreviation: string
  name: string
  language: string
  license: string
  licenseNote: string
  source: { name: string; url: string; date: string }
  /** File to download, relative to `public/bibles/`. */
  file: string
  /** Uncompressed size, to show download progress while the response streams in. */
  bytes: number
  /** One line about the translation, shown in the list of Bibles. */
  description?: string
  /** What its cover in the list of Bibles shows besides the abbreviation (see BibleCover). */
  cover?: BibleCoverDetails
  /** Fingerprint of this translation's file: it changes only when its text changes. */
  textHash: string
  verseCount: number
  /**
   * Credit line shown under each chapter, for translations whose license asks for one
   * (Creative Commons). Public-domain translations leave it out.
   */
  attribution?: string
  /** The license's own page, linked from the credit line. */
  licenseUrl?: string
  /** The original work's page (Creative Commons asks for a link to it), linked from the credit line. */
  sourceUrl?: string
  /** Book names in the translation's language, for translations not in English. */
  bookNames?: Partial<Record<BookId, string>>
  /** Expected shape, to validate a download before marking it complete. */
  books: { id: BookId; chapters: number; verses: number }[]
}

export type Manifest = {
  schema: 1
  /** Hash of the sources and generator; lets the build skip unchanged output. */
  generatedFrom: string
  translations: TranslationManifest[]
  /** Cross references between verses, a separate download used with any translation. */
  crossReferences?: CrossReferencesManifest
  /** The Hebrew and Greek words behind each verse, a separate download used with any translation. */
  wordStudy?: WordStudyManifest
  /** Easton's Bible Dictionary, a separate download. */
  dictionary?: DictionaryManifest
}

export type CrossReferencesManifest = {
  file: string
  /** Uncompressed size, for download progress. */
  bytes: number
  /** Fingerprint of the file: a different one means updated references. */
  textHash: string
  /** Verses that have cross references, and references in all. */
  verses: number
  references: number
  license: string
  attribution: string
  licenseUrl: string
  sourceUrl: string
  source: { name: string; url: string; date: string }
}

export type WordStudyManifest = Omit<CrossReferencesManifest, 'references'> & {
  /** Dictionary entries (Strong's numbers) used. */
  words: number
}

/** A Strong's dictionary entry: `[word, transliteration, meaning, KJV renderings]`. */
export type OriginalWordEntry = [lemma: string, transliteration: string, meaning: string, kjv: string]

/**
 * The generated word study file: each verse's original words in order, as `[Strong's key, the
 * KJV's English for it]` by verse code (see cross-references/codes.ts), and the dictionary.
 */
export type WordStudyFile = {
  schema: 1
  words: Record<string, OriginalWordEntry>
  verses: Record<string, [key: string, english: string][]>
}

/** The generated cross reference file: each verse's references, by verse code (see codes.ts). */
export type CrossReferencesFile = {
  schema: 1
  verses: Record<string, number[]>
}

/** A Bible dictionary entry: its headword as printed, and its paragraphs as plain text. */
export type DictionaryEntry = [title: string, paragraphs: string[]]

export type DictionaryManifest = Omit<CrossReferencesManifest, 'references' | 'verses'> & {
  /** Headwords in the dictionary. */
  entries: number
}

/** The generated dictionary file: entries by their lookup key (see study/dictionary-key.ts). */
export type DictionaryFile = {
  schema: 1
  entries: Record<string, DictionaryEntry>
}
