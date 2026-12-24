import { Bookmark, ChevronLeft, ChevronRight, NotebookPen } from 'lucide-react'
import { Link } from 'react-router'
import { bookName, chapterTitle, getBook, nextChapter, previousChapter, readerPath, type BookNames, type ChapterRef } from '../bible/navigation'
import { highlightStyles } from './highlight-colors'
import { scrollToVerse } from './reading-position'
import type { VerseMarks } from './verse-select'

/*
 * What the reader adds on wide screens, where the text column (kept to a comfortable line
 * length) leaves room on both sides: chapter arrows in the margins (80rem), and a panel with the
 * book's chapters and this chapter's highlights, bookmarks and notes (90rem).
 */

/**
 * Previous / next chapter in the side margins, staying in the middle of the screen while reading.
 * Mouse only: keyboard and screen reader users have the chapter bar under the text and ← / →.
 */
export function MarginArrows({ current, translationId, names }: { current: ChapterRef; translationId: string; names?: BookNames }) {
  return (
    <>
      <MarginArrow target={previousChapter(current)} translationId={translationId} names={names} direction="previous" />
      <MarginArrow target={nextChapter(current)} translationId={translationId} names={names} direction="next" />
    </>
  )
}

function MarginArrow({
  target,
  translationId,
  names,
  direction,
}: {
  target: ChapterRef | null
  translationId: string
  names?: BookNames
  direction: 'previous' | 'next'
}) {
  if (!target) return null
  const Icon = direction === 'previous' ? ChevronLeft : ChevronRight
  const label = `${direction === 'previous' ? 'Previous' : 'Next'} chapter: ${chapterTitle(target, names)} (${direction === 'previous' ? '←' : '→'})`
  return (
    <div className={`pointer-events-none absolute inset-y-0 hidden w-20 xl:block ${direction === 'previous' ? 'start-0' : 'end-0'}`}>
      <Link
        to={readerPath(translationId, target)}
        title={label}
        aria-hidden="true"
        tabIndex={-1}
        className="pointer-events-auto sticky top-[calc(50dvh-1.5rem)] mx-auto flex size-12 items-center justify-center rounded-full text-ink-muted hover:bg-surface hover:text-accent"
      >
        <Icon className="size-7" strokeWidth={1.75} />
      </Link>
    </div>
  )
}

/** Beside the text on the widest screens: jump to a chapter of this book, or to a verse you marked. */
export function ChapterPanel({
  current,
  translationId,
  names,
  language,
  marks,
}: {
  current: ChapterRef
  translationId: string
  names?: BookNames
  language?: string
  marks?: ReadonlyMap<number, VerseMarks>
}) {
  const book = getBook(current.bookId)
  const name = bookName(current.bookId, names)
  const marked = [...(marks ?? [])].sort(([a], [b]) => a - b)
  return (
    <aside aria-label="This book and chapter" className="hidden w-64 flex-none pe-6 min-[90rem]:block">
      <div className="sticky top-[5.5rem] flex max-h-[calc(100dvh-7rem)] flex-col gap-7 overflow-y-auto pt-12 pb-6">
        <section>
          <h2 lang={language} className="mb-3 text-xs font-semibold tracking-widest text-label uppercase">
            {name}
          </h2>
          <nav aria-label={`${name} chapters`} className="grid grid-cols-5 gap-1.5">
            {Array.from({ length: book.chapters }, (_, i) => i + 1).map((chapter) => (
              <Link
                key={chapter}
                to={readerPath(translationId, { bookId: current.bookId, chapter })}
                aria-current={chapter === current.chapter ? 'page' : undefined}
                aria-label={chapterTitle({ bookId: current.bookId, chapter }, names)}
                className="flex h-9 items-center justify-center rounded-md text-sm font-medium tabular-nums text-ink-muted hover:bg-surface hover:text-ink aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-on-accent"
              >
                {chapter}
              </Link>
            ))}
          </nav>
        </section>
        <section>
          <h2 className="mb-2 text-xs font-semibold tracking-widest text-label uppercase">In this chapter</h2>
          {marked.length === 0 ? (
            <p className="text-sm text-ink-muted">Select a verse to highlight it, save it or add a note.</p>
          ) : (
            <ul className="flex flex-col">
              {marked.map(([verse, mark]) => (
                <li key={verse}>
                  <button
                    type="button"
                    onClick={() => scrollToVerse(verse)}
                    className="flex min-h-9 w-full items-center gap-2.5 rounded-md px-2 text-start text-sm hover:bg-surface"
                  >
                    <span className="flex-1 font-medium">Verse {verse}</span>
                    {mark.highlight && (
                      <span
                        className={`size-3.5 rounded-full border ${highlightStyles[mark.highlight].swatch}`}
                        title={`${highlightStyles[mark.highlight].name} highlight`}
                      >
                        <span className="sr-only">{highlightStyles[mark.highlight].name} highlight</span>
                      </span>
                    )}
                    {mark.bookmarked && (
                      <>
                        <Bookmark className="size-4 text-accent" strokeWidth={2} aria-hidden="true" />
                        <span className="sr-only">saved</span>
                      </>
                    )}
                    {mark.note && (
                      <>
                        <NotebookPen className="size-4 text-accent" strokeWidth={2} aria-hidden="true" />
                        <span className="sr-only">note</span>
                      </>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </aside>
  )
}
