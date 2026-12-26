import { useSyncExternalStore } from 'react'
import type { CrossReferencesManifest, DictionaryManifest, TranslationManifest, WordStudyManifest } from '../bible/types.ts'
import {
  downloadCrossReferences,
  downloadDictionary,
  downloadTranslation,
  downloadWordStudy,
  DownloadError,
  type DownloadOptions,
} from './download.ts'

/**
 * Downloads in progress, kept outside React so they carry on while the user moves between
 * screens. Nothing here is persisted: a download that is cut off by closing the tab simply
 * starts again, and leaves no data behind (see downloadTranslation).
 */

export type DownloadState =
  | { status: 'downloading'; received: number; total: number }
  | { status: 'failed'; message: string }

type Downloads = Readonly<Record<string, DownloadState>>

let downloads: Downloads = {}
const controllers = new Map<string, AbortController>()
const listeners = new Set<() => void>()

function update(id: string, state: DownloadState | null) {
  const next = { ...downloads }
  if (state) next[id] = state
  else delete next[id]
  downloads = next
  listeners.forEach((listener) => listener())
}

/** Start (or retry) a download. Resolves true once the translation is stored. */
export function startDownload(entry: TranslationManifest, version: string): Promise<boolean> {
  return run(entry.id, entry.bytes, (options) => downloadTranslation(entry, version, options))
}

/** Download key of the cross references, alongside the translations' ids. */
export const crossReferencesDownload = 'cross-references'

/** Start (or retry) the cross references download. Resolves true once they are stored. */
export function startCrossReferencesDownload(entry: CrossReferencesManifest): Promise<boolean> {
  return run(crossReferencesDownload, entry.bytes, (options) => downloadCrossReferences(entry, options))
}

/** Download key of the original words. */
export const wordStudyDownload = 'word-study'

/** Start (or retry) the original words download. Resolves true once they are stored. */
export function startWordStudyDownload(entry: WordStudyManifest): Promise<boolean> {
  return run(wordStudyDownload, entry.bytes, (options) => downloadWordStudy(entry, options))
}

/** Download key of the Bible dictionary. */
export const dictionaryDownload = 'dictionary'

/** Start (or retry) the dictionary download. Resolves true once it is stored. */
export function startDictionaryDownload(entry: DictionaryManifest): Promise<boolean> {
  return run(dictionaryDownload, entry.bytes, (options) => downloadDictionary(entry, options))
}

async function run(id: string, bytes: number, task: (options: DownloadOptions) => Promise<void>): Promise<boolean> {
  if (controllers.has(id)) return false
  const controller = new AbortController()
  controllers.set(id, controller)
  update(id, { status: 'downloading', received: 0, total: bytes })
  try {
    await task({
      signal: controller.signal,
      onProgress: ({ received, total }) => update(id, { status: 'downloading', received, total }),
    })
    update(id, null)
    void requestPersistentStorage()
    return true
  } catch (error) {
    if (controller.signal.aborted) {
      update(id, null)
    } else {
      update(id, { status: 'failed', message: failureMessage(error) })
    }
    return false
  } finally {
    controllers.delete(id)
  }
}

export function cancelDownload(id: string) {
  controllers.get(id)?.abort()
}

export function dismissFailure(id: string) {
  if (downloads[id]?.status === 'failed') update(id, null)
}

export function useDownloads(): Downloads {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => downloads,
    () => downloads,
  )
}

function failureMessage(error: unknown): string {
  if (error instanceof DownloadError && error.kind === 'invalid') {
    return 'The download was incomplete or damaged. Please try again.'
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 'You are offline. Connect to the internet and try again.'
  return 'The download failed. Check your connection and try again.'
}

/**
 * Ask the browser not to clear our data under storage pressure. Matters most on iOS Safari,
 * which can evict site data after about a week of not being used.
 */
async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist()
  } catch {
    // Not supported: nothing else to do.
  }
}
