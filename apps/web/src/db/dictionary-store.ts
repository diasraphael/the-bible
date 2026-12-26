import type { DictionaryFile, DictionaryManifest } from '../features/bible/types.ts'
import { dictionaryKey } from '../features/study/dictionary-key.ts'
import { db, type DictionaryInfo } from './database.ts'

const infoKey = 'dictionary'

/** A dictionary article: its headword as printed and its paragraphs. */
export type DictionaryArticle = { title: string; paragraphs: string[] }

/** Store the dictionary in one transaction, replacing any earlier copy. */
export async function storeDictionary(entry: DictionaryManifest, file: DictionaryFile) {
  const records = Object.entries(file.entries).map(([key, entry]) => ({ key, entry }))
  const info: DictionaryInfo = {
    ...creditOf(entry),
    textHash: entry.textHash,
    bytes: entry.bytes,
    entries: entry.entries,
    downloadedAt: Date.now(),
  }
  await db.transaction('rw', db.dictionary, db.settings, async () => {
    await db.dictionary.clear()
    await db.dictionary.bulkPut(records)
    await db.settings.put({ key: infoKey, value: info })
  })
}

export async function deleteDictionary() {
  await db.transaction('rw', db.dictionary, db.settings, async () => {
    await db.dictionary.clear()
    await db.settings.delete(infoKey)
  })
}

/** What is on the device, or undefined when the dictionary is not downloaded. */
export async function getDictionaryInfo(): Promise<DictionaryInfo | undefined> {
  return (await db.settings.get(infoKey))?.value as DictionaryInfo | undefined
}

/** The article for a headword ("Propitiation", "mercy-seat"), if the dictionary has one. */
export async function getDictionaryArticle(headword: string): Promise<DictionaryArticle | undefined> {
  const record = await db.dictionary.get(dictionaryKey(headword))
  return record && { title: record.entry[0], paragraphs: record.entry[1] }
}

/** Take a newer manifest's credit line and links, without downloading again. */
export async function applyDictionaryManifest(entry: DictionaryManifest | undefined) {
  if (!entry) return
  await db.transaction('rw', db.settings, async () => {
    const info = await getDictionaryInfo()
    if (!info) return
    const next = { ...info, ...creditOf(entry) }
    if (JSON.stringify(next) !== JSON.stringify(info)) await db.settings.put({ key: infoKey, value: next })
  })
}

function creditOf(entry: DictionaryManifest) {
  return { attribution: entry.attribution, licenseUrl: entry.licenseUrl, sourceUrl: entry.sourceUrl }
}
