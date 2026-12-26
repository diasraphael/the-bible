import { Bookmark, ChevronLeft, ChevronRight, NotebookPen, PanelRightClose, PanelRightOpen } from 'lucide-react'
import { Link } from 'react-router'
import { bookName, chapterTitle, getBook, nextChapter, previousChapter, readerPath, type BookNames, type ChapterRef } from '../bible/navigation'
import { setChapterPanelState, useChapterPanelState } from './chapter-panel-state'
import { highlightStyles } from './highlight-colors'
import { scrollToVerse } from './reading-position'
import type { VerseMarks } from './verse-select'

/*
 * What the reader adds on wide screens, where the text column (kept to a comfortable line
 * length) leaves room on both sides: chapter arrows in the margins (xl), and a panel with the
 * book's chapters and this chapter's highlights, bookmarks and notes (2xl).
 */

/**
 * Previous / next chapter in the side margins, staying in the middle of the screen while reading.
 * Mouse only: keyboard and screen reader users have the chapter bar under the text and ← / →.
 */
export function MarginArrows({
  current,
  translationId,
  names,
  besidePanel,
}: {
  current: ChapterRef
  translationId: string
  names?: BookNames
  /** The verse panel is open, so the margins are narrower: the arrows wait for `2xl`. */
  besidePanel: boolean
}) {
  const props = { translationId, names, besidePanel }
  return (
    <>
      <MarginArrow target={previousChapter(current)} {...props} direction="previous" />
      <MarginArrow target={nextChapter(current)} {...props} direction="next" />
    </>
  )
}

function MarginArrow({
  target,
  translationId,
  names,
  besidePanel,
  direction,
}: {
  target: ChapterRef | null
  translationId: string
  names?: BookNames
  besidePanel: boolean
  direction: 'previous' | 'next'
}) {
  if (!target) return null
  const Icon = direction === 'previous' ? ChevronLeft : ChevronRight
  const label = `${direction === 'previous' ? 'Previous' : 'Next'} chapter: ${chapterTitle(target, names)} (${direction === 'previous' ? '←' : '→'})`
  return (
    <div className={`pointer-events-none absolute inset-y-0 hidden w-20 ${besidePanel ? '2xl:block' : 'xl:block'} ${direction === 'previous' ? 'start-0' : 'end-0'}`}>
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
  const open = useChapterPanelState() === 'open'
  const toggleLabel = open ? 'Hide chapters' : 'Show chapters'
  // Folding narrows the panel to its toggle while the contents fade; the text column widens to
  // match. The contents keep their width meanwhile (clipped, not reflowed), and once folded are
  // hidden, so they are out of the tab order. `overflow-x-clip`, not hidden, keeps `sticky` working.
  return (
    <aside
      aria-label="This book and chapter"
      className={`hidden flex-none overflow-x-clip transition-[width] duration-300 ease-out motion-reduce:transition-none 2xl:block ${
        open ? 'w-64' : 'w-16'
      }`}
    >
      <div className="sticky top-[5.5rem] flex max-h-[calc(100dvh-7rem)] w-58 flex-col overflow-y-auto pt-11 pb-6">
        <div className="mb-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setChapterPanelState(open ? 'closed' : 'open')}
            aria-expanded={open}
            aria-controls="chapter-panel-contents"
            title={toggleLabel}
            className="flex size-9 flex-none items-center justify-center rounded-md text-ink-muted hover:bg-surface hover:text-ink"
          >
            {open ? (
              <PanelRightClose className="size-5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <PanelRightOpen className="size-5" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span className="sr-only">{toggleLabel}</span>
          </button>
          <h2
            lang={language}
            className={`text-xs font-semibold tracking-widest whitespace-nowrap text-label uppercase transition-opacity duration-200 motion-reduce:transition-none ${
              open ? '' : 'opacity-0'
            }`}
          >
            {name}
          </h2>
        </div>
        <div
          id="chapter-panel-contents"
          className={`flex flex-col gap-7 transition-[opacity,visibility] duration-200 motion-reduce:transition-none ${open ? '' : 'invisible opacity-0'}`}
        >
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
      </div>
    </aside>
  )
}
