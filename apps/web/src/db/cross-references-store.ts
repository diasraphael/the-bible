import type { CrossReferencesFile, CrossReferencesManifest } from '../features/bible/types.ts'
import { decodeReferences, encodeVerse, type CrossReference } from '../features/cross-references/codes.ts'
import { db, type CrossReferencesInfo, type VerseRef } from './database.ts'

const infoKey = 'crossReferences'

/** Store the cross references in one transaction, replacing any earlier copy. */
export async function storeCrossReferences(entry: CrossReferencesManifest, file: CrossReferencesFile) {
  const records = Object.entries(file.verses).map(([code, refs]) => ({ code: Number(code), refs }))
  const info: CrossReferencesInfo = {
    ...creditOf(entry),
    textHash: entry.textHash,
    bytes: entry.bytes,
    verses: entry.verses,
    references: entry.references,
    downloadedAt: Date.now(),
  }
  await db.transaction('rw', db.crossReferences, db.settings, async () => {
    await db.crossReferences.clear()
    await db.crossReferences.bulkPut(records)
    await db.settings.put({ key: infoKey, value: info })
  })
}

export async function deleteCrossReferences() {
  await db.transaction('rw', db.crossReferences, db.settings, async () => {
    await db.crossReferences.clear()
    await db.settings.delete(infoKey)
  })
}

/** What is on the device, or undefined when the cross references are not downloaded. */
export async function getCrossReferencesInfo(): Promise<CrossReferencesInfo | undefined> {
  return (await db.settings.get(infoKey))?.value as CrossReferencesInfo | undefined
}

/** A verse's cross references, strongest first (none when not downloaded). */
export async function getCrossReferences(ref: VerseRef): Promise<CrossReference[]> {
  const record = await db.crossReferences.get(encodeVerse(ref))
  return record ? decodeReferences(record.refs) : []
}

/** Take a newer manifest's credit line and links, without downloading again. */
export async function applyCrossReferencesManifest(entry: CrossReferencesManifest | undefined) {
  if (!entry) return
  await db.transaction('rw', db.settings, async () => {
    const info = await getCrossReferencesInfo()
    if (!info) return
    const next = { ...info, ...creditOf(entry) }
    if (JSON.stringify(next) !== JSON.stringify(info)) await db.settings.put({ key: infoKey, value: next })
  })
}

function creditOf(entry: CrossReferencesManifest) {
  return {
    attribution: entry.attribution,
    licenseUrl: entry.licenseUrl,
    sourceUrl: entry.sourceUrl,
  }
}
