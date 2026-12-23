import { storeTranslation } from '../../db/bible-store.ts'
import type { Manifest, TranslationFile, TranslationManifest } from '../bible/types.ts'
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
  { signal, onProgress }: { signal?: AbortSignal; onProgress?: (progress: Progress) => void } = {},
): Promise<void> {
  let response: Response
  try {
    response = await fetch(`${biblesUrl}${entry.file}`, { signal })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new DownloadError('network', 'Download failed')
  }
  if (!response.ok || !response.body) throw new DownloadError('network', `Download failed (${response.status})`)

  // `bytes` in the manifest is the uncompressed size, which is what the body stream yields
  // even when the server sends it gzipped.
  const total = entry.bytes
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

  let file: unknown
  try {
    file = JSON.parse(await new Blob(chunks as BlobPart[]).text())
  } catch {
    throw new DownloadError('invalid', 'The downloaded file is damaged')
  }
  const problems = validateTranslation(file, entry)
  if (problems.length > 0) throw new DownloadError('invalid', `The downloaded file is incomplete: ${problems[0]}`)
  signal?.throwIfAborted()
  await storeTranslation(entry, version, file as TranslationFile)
}
