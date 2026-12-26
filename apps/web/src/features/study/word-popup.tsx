import { useLiveQuery } from 'dexie-react-hooks'
import { BookOpen, ChevronDown, X } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { VerseRef } from '../../db/database'
import { getOriginalWords, getWordStudyInfo } from '../../db/word-study-store'
import type { WordBox } from '../reader/verse-select'
import { DictionaryArticle } from './dictionary-article'
import type { HardWord } from './hard-words'
import { matchTappedWord } from './match-word'
import { Lemma } from './original-words'

/** Space kept between the popup and the word, and the screen's edges. */
const gap = 8
const edge = 12

/**
 * A dotted word's simple meaning, in a small popup beside it: one line about its original word
 * (when downloaded), more from Easton's Bible Dictionary, and the way into the verse panel.
 * Not modal: a tap outside, Escape or scrolling closes it.
 */
export function WordPopup({
  verseRef,
  word,
  hard,
  at,
  onClose,
  onOpenPanel,
}: {
  verseRef: VerseRef
  /** The word as tapped ("Begat"). */
  word: string
  hard: HardWord
  at: WordBox
  onClose: () => void
  onOpenPanel: (tab: 'verse' | 'words') => void
}) {
  const popup = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const [more, setMore] = useState(false)
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null)

  const original = useLiveQuery(async () => {
    if (!(await getWordStudyInfo())) return null
    const words = await getOriginalWords(verseRef)
    return words[matchTappedWord(words, word)] ?? null
  }, [verseRef.bookId, verseRef.chapter, verseRef.verse, word])

  // Below the word, or above it when there is no room; always on screen. Again when it grows ("More").
  useLayoutEffect(() => {
    const element = popup.current
    if (!element) return
    const position = () => {
      const { width, height } = element.getBoundingClientRect()
      const below = at.bottom + gap
      const top = below + height <= innerHeight - edge ? below : Math.max(edge, at.top - gap - height)
      const left = Math.min(Math.max(edge, (at.left + at.right) / 2 - width / 2), innerWidth - width - edge)
      setPlace({ left, top })
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(element)
    return () => observer.disconnect()
  }, [at])

  // Focus moves in for keyboard and screen reader users, and back on close.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    popup.current?.focus({ preventScroll: true })
    return () => {
      if (before?.isConnected) before.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    const onPointer = (event: PointerEvent) => {
      if (!popup.current?.contains(event.target as Node)) onClose()
    }
    // The word moves away from the popup when the page scrolls or resizes.
    const onMove = () => onClose()
    addEventListener('keydown', onKey)
    addEventListener('pointerdown', onPointer, true)
    addEventListener('scroll', onMove, { passive: true })
    addEventListener('resize', onMove)
    return () => {
      removeEventListener('keydown', onKey)
      removeEventListener('pointerdown', onPointer, true)
      removeEventListener('scroll', onMove)
      removeEventListener('resize', onMove)
    }
  }, [onClose])

  return (
    <div
      ref={popup}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      data-word-popup=""
      style={place ?? { left: 0, top: 0, visibility: 'hidden' }}
      className="fixed z-30 max-h-[min(30rem,calc(100dvh-1.5rem))] w-[min(22rem,calc(100vw-1.5rem))] overflow-y-auto rounded-[1.125rem] border border-line bg-sheet px-4.5 pt-3 pb-4 text-ink shadow-[0_10px_32px_rgb(30_26_20/0.22)] outline-none"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 id={titleId} lang="en" className="pt-1.5 text-lg font-semibold">
          {word}
        </h2>
        <button type="button" onClick={onClose} aria-label="Close" className="-me-2 flex size-10 flex-none items-center justify-center rounded-full text-ink-muted hover:bg-surface">
          <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
      <p className="text-[1.0625rem] leading-snug">{hard.meaning}</p>

      {original && (
        <p className="mt-2.5 line-clamp-2 text-sm text-ink-muted">
          {original.key.startsWith('G') ? 'Greek' : 'Hebrew'} <Lemma word={original} className="text-base text-ink" />{' '}
          <span className="italic">{original.transliteration}</span>: {original.meaning}
        </p>
      )}

      {hard.dictionary && (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => setMore(!more)}
            aria-expanded={more}
            className="-ms-1 flex min-h-11 items-center gap-1.5 rounded-md px-1 text-sm font-semibold text-accent"
          >
            <BookOpen className="size-4.5" strokeWidth={1.75} aria-hidden="true" />
            More from Easton’s Bible Dictionary
            <ChevronDown className={`size-4 transition-transform ${more ? 'rotate-180' : ''}`} strokeWidth={2} aria-hidden="true" />
          </button>
          {more && (
            <div className="mt-1 mb-1">
              <DictionaryArticle headword={hard.dictionary} />
            </div>
          )}
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onOpenPanel('verse')}
          className="h-11 rounded-full bg-surface text-sm font-semibold hover:bg-accent-tint"
        >
          Verse tools
        </button>
        <button
          type="button"
          onClick={() => onOpenPanel('words')}
          className="h-11 rounded-full bg-surface text-sm font-semibold hover:bg-accent-tint"
        >
          All words
        </button>
      </div>
    </div>
  )
}
