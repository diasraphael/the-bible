import { useSyncExternalStore } from 'react'
import type { TranslationRecord, VerseRecord } from '../../db/database'

/**
 * Compare mode: the translation shown under each verse, or null when off. Kept in localStorage,
 * like the text size, so a chapter opens in the right mode at once.
 */
const storageKey = 'compareWith'
const listeners = new Set<() => void>()
let current = read()

function read(): string | null {
  try {
    return localStorage.getItem(storageKey)
  } catch {
    return null
  }
}

export function setCompareWith(translationId: string | null) {
  current = translationId
  try {
    if (translationId) localStorage.setItem(storageKey, translationId)
    else localStorage.removeItem(storageKey)
  } catch {
    // Storage blocked: compare still applies until the page reloads.
  }
  listeners.forEach((listener) => listener())
}

export function useCompareWith(): string | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => current,
    () => null,
  )
}

/**
 * The translation to compare `main` with: the one chosen if it is on the device and not the one
 * being read, else another downloaded one. Undefined when compare is off or only one is downloaded.
 */
export function comparePartner(
  choice: string | null,
  main: TranslationRecord,
  installed: TranslationRecord[],
): TranslationRecord | undefined {
  if (!choice) return undefined
  const others = installed.filter((t) => t.id !== main.id)
  return others.find((t) => t.id === choice) ?? others[0]
}

export type CompareRow = { verse: number; main?: string; other?: string }

/**
 * Pair up two translations' verses by number, in order. A verse one translation numbers
 * differently (Romans 14:24-26 in WEB is 16:25-27 in KJV) gets a row with one side empty.
 */
export function compareRows(main: VerseRecord[], other: VerseRecord[]): CompareRow[] {
  const rows = new Map<number, CompareRow>()
  for (const v of main) rows.set(v.verse, { verse: v.verse, main: v.text })
  for (const v of other) rows.set(v.verse, { ...rows.get(v.verse), verse: v.verse, other: v.text })
  return [...rows.values()].sort((a, b) => a.verse - b.verse)
}
