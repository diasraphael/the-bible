import { useSyncExternalStore } from 'react'
import { mediaQuery, type Breakpoint } from './breakpoints'

/** Whether the screen is at least as wide as a breakpoint, like a `lg:` class. */
export function useBreakpoint(breakpoint: Breakpoint): boolean {
  return useMediaQuery(mediaQuery(breakpoint))
}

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
