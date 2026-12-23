import { useSyncExternalStore } from 'react'
import type { TranslationManifest } from '../bible/types.ts'
import { downloadTranslation, DownloadError } from './download.ts'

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
export async function startDownload(entry: TranslationManifest, version: string): Promise<boolean> {
  if (controllers.has(entry.id)) return false
  const controller = new AbortController()
  controllers.set(entry.id, controller)
  update(entry.id, { status: 'downloading', received: 0, total: entry.bytes })
  try {
    await downloadTranslation(entry, version, {
      signal: controller.signal,
      onProgress: ({ received, total }) => update(entry.id, { status: 'downloading', received, total }),
    })
    update(entry.id, null)
    void requestPersistentStorage()
    return true
  } catch (error) {
    if (controller.signal.aborted) {
      update(entry.id, null)
    } else {
      update(entry.id, { status: 'failed', message: failureMessage(error) })
    }
    return false
  } finally {
    controllers.delete(entry.id)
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
