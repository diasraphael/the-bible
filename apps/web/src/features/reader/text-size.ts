import { useSyncExternalStore } from 'react'

/**
 * Reader text size in px. Kept in localStorage, like the theme, so the first chapter renders at
 * the right size without waiting for the database.
 */
export const textSizes = [16, 17, 19, 21, 23, 26, 30] as const
export const defaultTextSize = 19

const storageKey = 'textSize'
const listeners = new Set<() => void>()
let current = read()

function read(): number {
  try {
    const stored = Number(localStorage.getItem(storageKey))
    return (textSizes as readonly number[]).includes(stored) ? stored : defaultTextSize
  } catch {
    return defaultTextSize
  }
}

export function setTextSize(size: number) {
  current = size
  try {
    if (size === defaultTextSize) localStorage.removeItem(storageKey)
    else localStorage.setItem(storageKey, String(size))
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

export function useTextSize(): number {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => current,
    () => defaultTextSize,
  )
}
