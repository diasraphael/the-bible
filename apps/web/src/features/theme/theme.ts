import { useSyncExternalStore } from 'react'

/**
 * Light / dark theme. The choice lives in localStorage, not IndexedDB, because it must be
 * read synchronously before the first paint: the inline script in index.html applies it
 * there, and this module keeps it in step afterwards. Keep the two in sync.
 *
 * The resolved theme is set as `data-theme` on <html>; the dark colors in index.css hang off it.
 */

export const themePreferences = ['system', 'light', 'dark'] as const
export type ThemePreference = (typeof themePreferences)[number]
export type Theme = 'light' | 'dark'

const storageKey = 'theme'
const darkQuery = '(prefers-color-scheme: dark)'
/** Browser UI color per theme, matching --color-canvas. */
const themeColors: Record<Theme, string> = { light: '#faf7f0', dark: '#0f1420' }

export function resolveTheme(preference: ThemePreference, systemIsDark: boolean): Theme {
  if (preference === 'system') return systemIsDark ? 'dark' : 'light'
  return preference
}

function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(storageKey)
    return themePreferences.includes(stored as ThemePreference) ? (stored as ThemePreference) : 'system'
  } catch {
    return 'system'
  }
}

function applyTheme() {
  const theme = resolveTheme(current, matchMedia(darkQuery).matches)
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[theme])
}

const listeners = new Set<() => void>()
let current: ThemePreference = 'system'

export function setThemePreference(preference: ThemePreference) {
  try {
    if (preference === 'system') localStorage.removeItem(storageKey)
    else localStorage.setItem(storageKey, preference)
  } catch {
    // Storage blocked (private mode): the choice still applies until the page reloads.
  }
  current = preference
  applyTheme()
  listeners.forEach((listener) => listener())
}

/** Start following the stored choice and the device setting. Call once at startup. */
export function initTheme() {
  current = readPreference()
  applyTheme()
  // Follow the device while the choice is System.
  matchMedia(darkQuery).addEventListener('change', applyTheme)
  // Follow changes made in another tab.
  addEventListener('storage', (event) => {
    if (event.key !== storageKey) return
    current = readPreference()
    applyTheme()
    listeners.forEach((listener) => listener())
  })
}

export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => current,
  )
}
