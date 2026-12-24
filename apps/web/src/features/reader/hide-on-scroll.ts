import { useEffect, useRef, useState, type RefObject } from 'react'

/**
 * Whether the reader bar should slide away: true after scrolling down past the top of the page,
 * false again on scrolling up. It stays shown while one of its menus is open or it has focus.
 */
export function useHideOnScroll(bar: RefObject<HTMLElement | null>): boolean {
  const [hidden, setHidden] = useState(false)
  const last = useRef(0)

  useEffect(() => {
    last.current = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      const delta = y - last.current
      // Ignore tiny movements (and iOS bounce at the edges), so the bar does not flicker.
      if (Math.abs(delta) < 6) return
      last.current = y
      const busy = bar.current?.contains(document.activeElement) || bar.current?.querySelector(':popover-open')
      setHidden(delta > 0 && y > 120 && !busy)
    }
    const show = () => setHidden(false)
    const element = bar.current
    window.addEventListener('scroll', onScroll, { passive: true })
    element?.addEventListener('focusin', show)
    return () => {
      window.removeEventListener('scroll', onScroll)
      element?.removeEventListener('focusin', show)
    }
  }, [bar])

  return hidden
}
