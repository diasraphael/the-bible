import { useSyncExternalStore } from 'react'

/**
 * A reader setting with a few fixed values, kept in localStorage so the first render already
 * uses it (no wait for the database). The default is not stored.
 */
export function storedChoice<T extends string>(storageKey: string, values: readonly T[], fallback: T) {
  const listeners = new Set<() => void>()
  let current = read()

  function read(): T {
    try {
      const stored = localStorage.getItem(storageKey)
      return values.find((value) => value === stored) ?? fallback
    } catch {
      return fallback
    }
  }

  function set(value: T) {
    current = value
    try {
      if (value === fallback) localStorage.removeItem(storageKey)
      else localStorage.setItem(storageKey, value)
    } catch {
      // Storage blocked: the choice still applies until the page reloads.
    }
    listeners.forEach((listener) => listener())
  }

  function use(): T {
    return useSyncExternalStore(
      (listener) => {
        listeners.add(listener)
        return () => listeners.delete(listener)
      },
      () => current,
      () => fallback,
    )
  }

  return { set, use }
}
