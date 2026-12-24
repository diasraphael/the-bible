import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { nextChapter, previousChapter, readerPath, type ChapterRef } from '../bible/navigation'

/** ← and → turn the chapter, unless typing, using a dialog or holding a modifier key. */
export function useChapterKeys(current: ChapterRef | null, translationId: string, enabled: boolean) {
  const navigate = useNavigate()
  const bookId = current?.bookId
  const chapter = current?.chapter
  useEffect(() => {
    if (!bookId || !chapter || !enabled) return
    const here: ChapterRef = { bookId, chapter }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], [role="radiogroup"]')) return
      const next = event.key === 'ArrowLeft' ? previousChapter(here) : nextChapter(here)
      if (!next) return
      event.preventDefault()
      navigate(readerPath(translationId, next))
    }
    addEventListener('keydown', onKeyDown)
    return () => removeEventListener('keydown', onKeyDown)
  }, [bookId, chapter, translationId, enabled, navigate])
}
