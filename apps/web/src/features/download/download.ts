import { storeTranslation } from '../../db/bible-store.ts'
import { storeCrossReferences } from '../../db/cross-references-store.ts'
import { storeDictionary } from '../../db/dictionary-store.ts'
import { storeWordStudy } from '../../db/word-study-store.ts'
import type {
  CrossReferencesFile,
  CrossReferencesManifest,
  DictionaryFile,
  DictionaryManifest,
  Manifest,
  TranslationFile,
  TranslationManifest,
  WordStudyFile,
  WordStudyManifest,
} from '../bible/types.ts'
import { validateTranslation } from './validate.ts'

/** Where the generated Bible files are served (apps/web/public/bibles). */
export const biblesUrl = `${import.meta.env.BASE_URL}bibles/`

export type Progress = { received: number; total: number }

export class DownloadError extends Error {
  readonly kind: 'network' | 'invalid'
  constructor(kind: 'network' | 'invalid', message: string) {
    super(message)
    this.kind = kind
  }
}

export async function fetchManifest(signal?: AbortSignal): Promise<Manifest> {
  const response = await fetch(`${biblesUrl}manifest.json`, { signal, cache: 'no-cache' })
  if (!response.ok) throw new DownloadError('network', `Manifest request failed (${response.status})`)
  const manifest = (await response.json()) as Manifest
  if (manifest.schema !== 1) throw new DownloadError('invalid', `Unsupported manifest schema ${manifest.schema}`)
  return manifest
}

/**
 * Download one translation, validate it against the manifest and store it on the device.
 * Nothing is written until the whole file has arrived and passed validation, and it is then
 * stored in one transaction, so an interrupted download leaves nothing behind.
 * Rejects with an AbortError when `signal` aborts.
 */
export async function downloadTranslation(
  entry: TranslationManifest,
  version: string,
  options: DownloadOptions = {},
): Promise<void> {
  const file = await fetchJson(entry.file, entry.bytes, options)
  const problems = validateTranslation(file, entry)
  if (problems.length > 0) throw new DownloadError('invalid', `The downloaded file is incomplete: ${problems[0]}`)
  options.signal?.throwIfAborted()
  await storeTranslation(entry, version, file as TranslationFile)
}

/** The cross references, checked against the manifest, stored like a translation. */
export async function downloadCrossReferences(entry: CrossReferencesManifest, options: DownloadOptions = {}): Promise<void> {
  const file = (await fetchJson(entry.file, entry.bytes, options)) as Partial<CrossReferencesFile> | null
  const verses = file?.schema === 1 && file.verses && typeof file.verses === 'object' ? Object.values(file.verses) : null
  if (!verses || verses.length !== entry.verses || verses.some((refs) => !Array.isArray(refs))) {
    throw new DownloadError('invalid', 'The downloaded cross references are incomplete')
  }
  options.signal?.throwIfAborted()
  await storeCrossReferences(entry, file as CrossReferencesFile)
}

/** The original words and their dictionary, checked against the manifest, stored like a translation. */
export async function downloadWordStudy(entry: WordStudyManifest, options: DownloadOptions = {}): Promise<void> {
  const file = (await fetchJson(entry.file, entry.bytes, options)) as Partial<WordStudyFile> | null
  const verses = file?.schema === 1 && file.verses && typeof file.verses === 'object' ? Object.values(file.verses) : null
  const words = file?.words && typeof file.words === 'object' ? Object.keys(file.words).length : -1
  if (!verses || verses.length !== entry.verses || words !== entry.words || verses.some((list) => !Array.isArray(list))) {
    throw new DownloadError('invalid', 'The downloaded original words are incomplete')
  }
  options.signal?.throwIfAborted()
  await storeWordStudy(entry, file as WordStudyFile)
}

/** Easton's Bible Dictionary, checked against the manifest, stored like a translation. */
export async function downloadDictionary(entry: DictionaryManifest, options: DownloadOptions = {}): Promise<void> {
  const file = (await fetchJson(entry.file, entry.bytes, options)) as Partial<DictionaryFile> | null
  const entries = file?.schema === 1 && file.entries && typeof file.entries === 'object' ? Object.values(file.entries) : null
  if (!entries || entries.length !== entry.entries || entries.some((item) => !Array.isArray(item) || !Array.isArray(item[1]))) {
    throw new DownloadError('invalid', 'The downloaded dictionary is incomplete')
  }
  options.signal?.throwIfAborted()
  await storeDictionary(entry, file as DictionaryFile)
}

export type DownloadOptions = { signal?: AbortSignal; onProgress?: (progress: Progress) => void }

/** Fetch one generated file as a stream, reporting progress against its known size, and parse it. */
async function fetchJson(name: string, total: number, { signal, onProgress }: DownloadOptions): Promise<unknown> {
  let response: Response
  try {
    response = await fetch(`${biblesUrl}${name}`, { signal })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new DownloadError('network', 'Download failed')
  }
  if (!response.ok || !response.body) throw new DownloadError('network', `Download failed (${response.status})`)

  // `bytes` in the manifest is the uncompressed size, which is what the body stream yields
  // even when the server sends it gzipped.
  const chunks: Uint8Array[] = []
  let received = 0
  const reader = response.body.getReader()
  onProgress?.({ received, total })
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      received += value.byteLength
      onProgress?.({ received: Math.min(received, total), total })
    }
  } catch (error) {
    if (signal?.aborted) throw error
    throw new DownloadError('network', 'Download interrupted')
  }

  try {
    return JSON.parse(await new Blob(chunks as BlobPart[]).text())
  } catch {
    throw new DownloadError('invalid', 'The downloaded file is damaged')
  }
}
