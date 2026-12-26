import { useSyncExternalStore } from 'react'

/** Tailwind's `lg` breakpoint (see `--breakpoint-lg`): wide screens get side-by-side layouts. */
export const wideScreen = '(min-width: 70rem)'

/** Whether a media query matches now, following changes (window resized, device rotated). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof matchMedia !== 'function') return () => {}
      const list = matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => typeof matchMedia === 'function' && matchMedia(query).matches,
  )
}
