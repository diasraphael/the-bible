import type { OriginalWordEntry, WordStudyFile, WordStudyManifest } from '../features/bible/types.ts'
import { encodeVerse } from '../features/cross-references/codes.ts'
import { db, type VerseRef, type WordStudyInfo } from './database.ts'

const infoKey = 'wordStudy'

/** A word behind a verse: its Strong's number, the KJV's English for it, and its dictionary entry. */
export type OriginalWord = {
  /** "G25" (Greek) or "H7225" (Hebrew). */
  key: string
  english: string
  lemma: string
  transliteration: string
  meaning: string
  kjv: string
}

/** Store the original words and dictionary in one transaction, replacing any earlier copy. */
export async function storeWordStudy(entry: WordStudyManifest, file: WordStudyFile) {
  const verses = Object.entries(file.verses).map(([code, words]) => ({ code: Number(code), words }))
  const lexicon = Object.entries(file.words).map(([key, entry]) => ({ key, entry }))
  const info: WordStudyInfo = {
    ...creditOf(entry),
    textHash: entry.textHash,
    bytes: entry.bytes,
    verses: entry.verses,
    words: entry.words,
    downloadedAt: Date.now(),
  }
  await db.transaction('rw', db.originalWords, db.lexicon, db.settings, async () => {
    await db.originalWords.clear()
    await db.lexicon.clear()
    await db.originalWords.bulkPut(verses)
    await db.lexicon.bulkPut(lexicon)
    await db.settings.put({ key: infoKey, value: info })
  })
}

export async function deleteWordStudy() {
  await db.transaction('rw', db.originalWords, db.lexicon, db.settings, async () => {
    await db.originalWords.clear()
    await db.lexicon.clear()
    await db.settings.delete(infoKey)
  })
}

/** What is on the device, or undefined when the original words are not downloaded. */
export async function getWordStudyInfo(): Promise<WordStudyInfo | undefined> {
  return (await db.settings.get(infoKey))?.value as WordStudyInfo | undefined
}

/** A verse's original words in order, each with its dictionary entry (none when not downloaded). */
export async function getOriginalWords(ref: VerseRef): Promise<OriginalWord[]> {
  const record = await db.originalWords.get(encodeVerse(ref))
  if (!record) return []
  const entries = await db.lexicon.bulkGet(record.words.map(([key]) => key))
  return record.words.flatMap(([key, english], i) => {
    const entry: OriginalWordEntry | undefined = entries[i]?.entry
    if (!entry) return []
    const [lemma, transliteration, meaning, kjv] = entry
    return [{ key, english, lemma, transliteration, meaning, kjv }]
  })
}

/** Take a newer manifest's credit line and links, without downloading again. */
export async function applyWordStudyManifest(entry: WordStudyManifest | undefined) {
  if (!entry) return
  await db.transaction('rw', db.settings, async () => {
    const info = await getWordStudyInfo()
    if (!info) return
    const next = { ...info, ...creditOf(entry) }
    if (JSON.stringify(next) !== JSON.stringify(info)) await db.settings.put({ key: infoKey, value: next })
  })
}

function creditOf(entry: WordStudyManifest) {
  return { attribution: entry.attribution, licenseUrl: entry.licenseUrl, sourceUrl: entry.sourceUrl }
}
