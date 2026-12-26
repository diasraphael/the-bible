import { useEffect, type RefObject } from 'react'

/** The toolbar popovers' width: `w-[min(20rem,calc(100vw-1.5rem))]`. */
const popoverWidth = () => Math.min(320, innerWidth - 24)
const edge = 12

/**
 * Opens a toolbar popover under the button that opens it, lined up with its start or end edge
 * and kept on screen. The toolbar's contents keep to the page's frame on wide screens, so a fixed
 * place at the screen's edge would leave the popover far from its button.
 */
export function usePopoverBelow(popover: RefObject<HTMLElement | null>, align: 'start' | 'end') {
  useEffect(() => {
    const element = popover.current
    if (!element) return
    const place = (event: Event) => {
      if ((event as ToggleEvent).newState !== 'open') return
      const button = document.querySelector(`[popovertarget="${element.id}"]`)
      if (!button) return
      const box = button.getBoundingClientRect()
      if (align === 'end') {
        element.style.right = `${Math.max(edge, innerWidth - box.right)}px`
        element.style.left = 'auto'
      } else {
        element.style.left = `${Math.max(edge, Math.min(box.left, innerWidth - popoverWidth() - edge))}px`
        element.style.right = 'auto'
      }
    }
    element.addEventListener('beforetoggle', place)
    return () => element.removeEventListener('beforetoggle', place)
  }, [popover, align])
}
