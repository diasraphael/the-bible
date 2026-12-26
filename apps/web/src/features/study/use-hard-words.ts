import { useEffect, useSyncExternalStore } from 'react'
import { hardWordIndex, type HardWordIndex, type HardWordsData } from './hard-words'

/** The hard-words list, and which Bibles are in older English. */
export type HardWords = { index: HardWordIndex; oldBibles: ReadonlySet<string> }

let loaded: HardWords | null = null
let loading: Promise<void> | null = null
const listeners = new Set<() => void>()

/** The list is its own chunk of the app (precached, so it works offline), loaded when first needed. */
function load() {
  loading ??= import('../../../../../data/sources/hard-words.json')
    .then((module) => {
      const data = module.default as unknown as HardWordsData
      loaded = { index: hardWordIndex(data), oldBibles: new Set(data.oldBibles) }
      listeners.forEach((listener) => listener())
    })
    .catch(() => {
      // A failed load (an update in progress) is tried again next time.
      loading = null
    })
}

/** The hard-words list for an English Bible; null for other languages, and while it loads. */
export function useHardWords(language: string | undefined): HardWords | null {
  const english = !language || language === 'en'
  useEffect(() => {
    if (english) load()
  }, [english])
  const value = useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => loaded,
    () => null,
  )
  return english ? value : null
}
