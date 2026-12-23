import { useEffect } from 'react'
import { saveReadingProgress } from '../../db/user-store'
import type { BookId } from '../bible/books'

/** Distance from the top of the window to the line under the sticky reader bar. */
const readingLine = 96

/** The verse at the top of the screen: the last verse number that has scrolled up to the reading line. */
export function verseAtReadingLine(container: HTMLElement): number {
  let current = 1
  for (const marker of container.querySelectorAll<HTMLElement>('sup[id^="v"]')) {
    if (marker.getBoundingClientRect().top > readingLine) break
    current = Number(marker.id.slice(1)) || current
  }
  return current
}

/** Scroll so verse `n` sits just under the reader bar (the `scroll-mt` on verse numbers). */
export function scrollToVerse(n: number): boolean {
  const marker = document.getElementById(`v${n}`)
  if (!marker) return false
  marker.scrollIntoView({ block: 'start' })
  return true
}

/**
 * While a chapter is on screen, save the verse at the top of the screen once scrolling
 * settles, so "Continue reading" can return to it. Pass `bookId` null to pause.
 */
export function useReadingPosition(
  container: React.RefObject<HTMLElement | null>,
  translationId: string,
  bookId: BookId | null,
  chapter: number,
) {
  useEffect(() => {
    if (!bookId) return
    let timer: ReturnType<typeof setTimeout> | undefined
    let last = 0
    const onScroll = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        const element = container.current
        if (!element) return
        const verse = verseAtReadingLine(element)
        if (verse === last) return
        last = verse
        void saveReadingProgress(translationId, { bookId, chapter, verse })
      }, 400)
    }
    addEventListener('scroll', onScroll, { passive: true })
    return () => {
      clearTimeout(timer)
      removeEventListener('scroll', onScroll)
    }
  }, [container, translationId, bookId, chapter])
}
