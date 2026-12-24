import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { chapterTitle, getBook, nextChapter, previousChapter, readerPath, type BookNames, type ChapterRef } from '../bible/navigation'
import { useBookNames } from '../bible/use-book-names'

/**
 * The design's joined chapter bar: previous | current (opens the picker) | next.
 * Crosses into the neighbouring book at either end, where it names the book.
 */
export function ChapterPager({
  current,
  translationId,
  onOpenPicker,
}: {
  current: ChapterRef
  translationId: string
  onOpenPicker: () => void
}) {
  const previous = previousChapter(current)
  const next = nextChapter(current)
  const book = getBook(current.bookId)
  const names = useBookNames(translationId)
  return (
    <nav aria-label="Chapter navigation" className="mt-10 flex min-h-15 items-stretch overflow-hidden rounded-[1.125rem] bg-surface">
      <Side target={previous} current={current} translationId={translationId} names={names} direction="previous" />
      <button
        type="button"
        onClick={onOpenPicker}
        aria-haspopup="dialog"
        className="flex flex-1 flex-col items-center justify-center gap-1 border-x border-line px-2 hover:bg-accent-tint"
      >
        <span className="font-semibold">{chapterTitle(current, names)}</span>
        <span className="text-xs text-ink-muted">
          Chapter {current.chapter} of {book.chapters}
        </span>
        {/* Named by its visible text (what voice control users say), then what it does. */}
        <span className="sr-only">, choose chapter</span>
      </button>
      <Side target={next} current={current} translationId={translationId} names={names} direction="next" />
    </nav>
  )
}

function Side({
  target,
  current,
  translationId,
  names,
  direction,
}: {
  target: ChapterRef | null
  current: ChapterRef
  translationId: string
  names: BookNames | undefined
  direction: 'previous' | 'next'
}) {
  if (!target) return <span className="w-19" aria-hidden="true" />
  // Within the book the number is enough; across books, name the book.
  const label = target.bookId === current.bookId ? String(target.chapter) : chapterTitle(target, names)
  const Icon = direction === 'previous' ? ChevronLeft : ChevronRight
  return (
    <Link
      to={readerPath(translationId, target)}
      aria-label={`${direction === 'previous' ? 'Previous' : 'Next'} chapter, ${chapterTitle(target, names)}`}
      className={`flex min-w-19 items-center justify-center gap-1 px-3 font-semibold tabular-nums hover:bg-accent-tint hover:text-accent ${
        direction === 'next' ? 'flex-row-reverse' : ''
      } ${target.bookId === current.bookId ? '' : 'max-w-36 text-sm'}`}
    >
      <Icon className="size-4 flex-none" strokeWidth={2.25} aria-hidden="true" />
      <span className="truncate">{label}</span>
    </Link>
  )
}
