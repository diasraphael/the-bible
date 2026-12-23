import { useCallback, useEffect, useState } from 'react'
import type { Manifest } from '../bible/types.ts'
import { fetchManifest } from './download.ts'

export type ManifestState =
  | { status: 'loading' }
  | { status: 'ready'; manifest: Manifest }
  | { status: 'offline' }
  | { status: 'error' }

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
    fetchManifest(controller.signal).then(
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
