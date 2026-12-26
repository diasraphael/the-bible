import { useSyncExternalStore } from 'react'
import { mediaQuery } from '../../lib/breakpoints'

/**
 * Reader text size in px. Kept in localStorage, like the theme, so the first chapter renders at
 * the right size without waiting for the database.
 */
export const textSizes = [16, 17, 19, 21, 23, 26, 30] as const
export const defaultTextSize = 19

/**
 * Until the user picks a size, larger screens read larger: a laptop sits further from the eyes
 * than a phone, and the text column (which follows the text size) then fills more of the screen.
 */
const wideDefaults = [
  { query: mediaQuery('3xl'), size: 23 },
  { query: mediaQuery('xl'), size: 21 },
] as const

const storageKey = 'textSize'
const listeners = new Set<() => void>()
let chosen = read()

function read(): number | null {
  try {
    const stored = Number(localStorage.getItem(storageKey))
    return (textSizes as readonly number[]).includes(stored) ? stored : null
  } catch {
    return null
  }
}

function screenDefault(): number {
  if (typeof matchMedia !== 'function') return defaultTextSize
  return wideDefaults.find(({ query }) => matchMedia(query).matches)?.size ?? defaultTextSize
}

/** The user's choice, kept even when it equals the screen's default. */
export function setTextSize(size: number) {
  chosen = size
  try {
    localStorage.setItem(storageKey, String(size))
  } catch {
    // Storage blocked: the size still applies until the page reloads.
  }
  listeners.forEach((listener) => listener())
}

/** One step larger (+1) or smaller (-1); stays put at either end. */
export function stepTextSize(size: number, direction: 1 | -1): number {
  const index = textSizes.indexOf(size as (typeof textSizes)[number])
  return textSizes[Math.min(textSizes.length - 1, Math.max(0, index + direction))]!
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const queries = typeof matchMedia === 'function' ? wideDefaults.map(({ query }) => matchMedia(query)) : []
  for (const query of queries) query.addEventListener('change', listener)
  return () => {
    listeners.delete(listener)
    for (const query of queries) query.removeEventListener('change', listener)
  }
}

export function useTextSize(): number {
  return useSyncExternalStore(
    subscribe,
    () => chosen ?? screenDefault(),
    () => defaultTextSize,
  )
}
