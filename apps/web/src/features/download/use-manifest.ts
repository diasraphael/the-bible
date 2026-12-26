import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { applyManifest, hasNewerText, listTranslations } from '../../db/bible-store.ts'
import { applyCrossReferencesManifest } from '../../db/cross-references-store.ts'
import { applyWordStudyManifest } from '../../db/word-study-store.ts'
import { applyDictionaryManifest } from '../../db/dictionary-store.ts'
import type { TranslationRecord } from '../../db/database.ts'
import type { Manifest, TranslationManifest } from '../bible/types.ts'
import { fetchManifest } from './download.ts'

export type ManifestState =
  | { status: 'loading' }
  | { status: 'ready'; manifest: Manifest }
  | { status: 'offline' }
  | { status: 'error' }

let latest: Manifest | null = null
const listeners = new Set<() => void>()

/**
 * Fetch the manifest, bring the downloaded translations' details up to date with it (credit
 * lines, links, book names), and share it with the rest of the app. The app shell calls this
 * once when it starts; offline it simply fails.
 */
export async function loadManifest(signal?: AbortSignal): Promise<Manifest> {
  const manifest = await fetchManifest(signal)
  latest = manifest
  listeners.forEach((listener) => listener())
  // Best effort: a failure here only means the old details stay until the next start.
  await applyManifest(manifest).catch(() => undefined)
  await applyCrossReferencesManifest(manifest.crossReferences).catch(() => undefined)
  await applyWordStudyManifest(manifest.wordStudy).catch(() => undefined)
  await applyDictionaryManifest(manifest.dictionary).catch(() => undefined)
  return manifest
}

/** The manifest loaded most recently in this session, or null before one has loaded. */
export function useLatestManifest(): Manifest | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => latest,
    () => null,
  )
}

export type TranslationUpdate = { record: TranslationRecord; entry: TranslationManifest }

/** Downloaded translations whose text has changed since they were downloaded. */
export function useTranslationUpdates(): TranslationUpdate[] {
  const manifest = useLatestManifest()
  const installed = useLiveQuery(listTranslations)
  if (!manifest || !installed) return []
  return installed.flatMap((record) => {
    const entry = manifest.translations.find((t) => t.id === record.id)
    return entry && hasNewerText(record, entry) ? [{ record, entry }] : []
  })
}

/** The list of translations available to download. Retries by itself when the device comes back online. */
export function useManifest(): { state: ManifestState; retry: () => void } {
  const [state, setState] = useState<ManifestState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    loadManifest(controller.signal).then(
      (manifest) => setState({ status: 'ready', manifest }),
      () => {
        if (!controller.signal.aborted) setState({ status: navigator.onLine ? 'error' : 'offline' })
      },
    )
    return () => controller.abort()
  }, [attempt])

  const needsRetry = state.status === 'offline' || state.status === 'error'
  useEffect(() => {
    if (!needsRetry) return
    addEventListener('online', retry)
    return () => removeEventListener('online', retry)
  }, [needsRetry, retry])

  return { state, retry }
}
