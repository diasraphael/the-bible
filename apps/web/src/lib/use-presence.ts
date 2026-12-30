import { useEffect, useState } from 'react'

/**
 * For something that slides in and out: `mounted` while it is open or still leaving (`ms`, its
 * transition), and `shown` once it has been on screen a frame in its hidden place, so the change
 * to `shown` is what animates. Opening, it is mounted at once and shown a frame later; closing, it
 * is hidden at once and unmounted when the transition is over.
 */
export function usePresence(open: boolean, ms: number): { mounted: boolean; shown: boolean } {
  const [mounted, setMounted] = useState(open)
  const [shown, setShown] = useState(open)
  // On opening or closing, set what follows at once (during render, as React suggests).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setMounted(true)
    else setShown(false)
  }
  useEffect(() => {
    if (open) {
      let inner = 0
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setShown(true))
      })
      return () => {
        cancelAnimationFrame(outer)
        cancelAnimationFrame(inner)
      }
    }
    const timer = setTimeout(() => setMounted(false), ms)
    return () => clearTimeout(timer)
  }, [open, ms])
  return { mounted: open || mounted, shown: open && shown }
}
