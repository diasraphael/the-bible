import { useSyncExternalStore } from 'react'

/**
 * How the reader lays out a chapter: as the translation's paragraphs and poetry lines, or with
 * each verse on its own line. Kept in localStorage, like the text size.
 */
export type VerseLayout = 'paragraphs' | 'verses'
export const defaultVerseLayout: VerseLayout = 'paragraphs'

const storageKey = 'verseLayout'
const listeners = new Set<() => void>()
let current = read()

function read(): VerseLayout {
  try {
    return localStorage.getItem(storageKey) === 'verses' ? 'verses' : defaultVerseLayout
  } catch {
    return defaultVerseLayout
  }
}

export function setVerseLayout(layout: VerseLayout) {
  current = layout
  try {
    if (layout === defaultVerseLayout) localStorage.removeItem(storageKey)
    else localStorage.setItem(storageKey, layout)
  } catch {
    // Storage blocked: the layout still applies until the page reloads.
  }
  listeners.forEach((listener) => listener())
}

export function useVerseLayout(): VerseLayout {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => current,
    () => defaultVerseLayout,
  )
}
