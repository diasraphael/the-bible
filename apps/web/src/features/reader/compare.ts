import { useSyncExternalStore } from 'react'
import type { TranslationRecord, VerseRecord } from '../../db/database'

/**
 * Compare mode: the translations shown under each verse (at most two, so three in all), none when
 * off. Kept in localStorage, like the text size, so a chapter opens in the right mode at once.
 * Stored as ids joined by commas (an older single id reads as one).
 */
const storageKey = 'compareWith'
/** The most translations compare shows, the one being read included. */
export const maxCompared = 3
const listeners = new Set<() => void>()
let current = read()

function read(): string {
  try {
    return localStorage.getItem(storageKey) ?? ''
  } catch {
    return ''
  }
}

export function setCompareWith(translationIds: readonly string[]) {
  current = translationIds.slice(0, maxCompared - 1).join(',')
  try {
    if (current) localStorage.setItem(storageKey, current)
    else localStorage.removeItem(storageKey)
  } catch {
    // Storage blocked: compare still applies until the page reloads.
  }
  listeners.forEach((listener) => listener())
}

/** The ids chosen to compare with, joined by commas ('' when off): a string, so it stays equal between renders. */
export function useCompareWith(): string {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => current,
    () => '',
  )
}

/**
 * The translations to compare `main` with: those chosen that are on the device and not the one
 * being read (at most two). If none of the chosen ones is left, another downloaded one. Empty
 * when compare is off or only one translation is downloaded.
 */
export function comparePartners(choice: string, main: TranslationRecord, installed: readonly TranslationRecord[]): TranslationRecord[] {
  if (!choice) return []
  const others = installed.filter((t) => t.id !== main.id)
  const chosen = [...new Set(choice.split(','))].flatMap((id) => others.filter((t) => t.id === id))
  if (chosen.length) return chosen.slice(0, maxCompared - 1)
  return others.slice(0, 1)
}

/** "Each verse shows KJV, then BSB, then WEB." */
export function compareOrderNote(translations: readonly { abbreviation: string }[]): string {
  return `Each verse shows ${translations.map((t) => t.abbreviation).join(', then ')}.`
}

/** One verse in each compared translation, in order (the one being read first); undefined where it lacks the verse. */
export type CompareRow = { verse: number; texts: (string | undefined)[] }

/**
 * Line up translations' verses by number, in order. A verse one translation numbers
 * differently (Romans 14:24-26 in WEB is 16:25-27 in KJV) gets a row with the others empty.
 */
export function compareRows(translations: readonly VerseRecord[][]): CompareRow[] {
  const rows = new Map<number, CompareRow>()
  translations.forEach((verses, index) => {
    for (const v of verses) {
      const row = rows.get(v.verse) ?? { verse: v.verse, texts: translations.map(() => undefined) }
      row.texts[index] = v.text
      rows.set(v.verse, row)
    }
  })
  return [...rows.values()].sort((a, b) => a.verse - b.verse)
}

/**
 * The order of translations after one of them (`slot`, 0 being the one read) is changed to `id`:
 * if `id` was already shown, the two swap places.
 */
export function chooseInSlot(order: readonly string[], slot: number, id: string): string[] {
  const next = [...order]
  const was = next.indexOf(id)
  if (was >= 0) next[was] = next[slot]!
  next[slot] = id
  return next
}
