import { ChevronDown, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { books, type BookId, type Testament } from '../bible/books'
import { getBook, readerPath, type ChapterRef } from '../bible/navigation'

/**
 * "Find a passage" from the design: Old / New Testament, then a list of books where the open
 * book shows its chapters. A modal dialog, so focus stays inside and Escape closes it.
 * Render it only while open.
 */
export function BookPicker({
  onClose,
  translationId,
  current,
}: {
  onClose: () => void
  translationId: string
  current: ChapterRef
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [testament, setTestament] = useState<Testament>(getBook(current.bookId).testament)
  const [expanded, setExpanded] = useState<BookId | null>(current.bookId)

  // Mounted only while open: show as a modal, with the current book in view.
  useEffect(() => {
    dialog.current?.showModal()
    dialog.current?.querySelector(`[data-book="${current.bookId}"]`)?.scrollIntoView({ block: 'center' })
  }, [current.bookId])

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="book-picker-title"
      className="m-0 h-dvh max-h-none w-full max-w-none bg-canvas text-ink backdrop:bg-ink/30 md:m-auto md:h-[min(52rem,90dvh)] md:max-w-xl md:rounded-lg md:shadow-xl"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 px-5 pt-5 md:px-6">
          <h2 id="book-picker-title" className="text-3xl font-bold tracking-tight">
            Find a passage
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface"
          >
            <X className="size-6" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="mx-5 mt-4 flex rounded-md bg-surface p-1 md:mx-6" role="group" aria-label="Testament">
          {(['OT', 'NT'] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={testament === t}
              onClick={() => setTestament(t)}
              className="h-10 flex-1 rounded-[0.6rem] text-sm font-medium text-ink-muted aria-pressed:bg-canvas aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-sm"
            >
              {t === 'OT' ? 'Old Testament' : 'New Testament'}
            </button>
          ))}
        </div>

        <ul className="mt-2 flex-1 overflow-y-auto px-5 pb-8 md:px-6">
          {books
            .filter((book) => book.testament === testament)
            .map((book) => {
              const isOpen = expanded === book.id
              return (
                <li key={book.id} data-book={book.id} className="border-b border-line">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpanded(isOpen ? null : book.id)}
                    className="flex min-h-13 w-full items-center justify-between text-start text-xl aria-expanded:font-medium aria-expanded:text-accent"
                  >
                    {book.name}
                    {isOpen ? (
                      <ChevronDown className="size-5 flex-none" strokeWidth={2.25} aria-hidden="true" />
                    ) : (
                      <ChevronRight className="size-5 flex-none text-ink-muted" strokeWidth={2} aria-hidden="true" />
                    )}
                  </button>
                  {isOpen && (
                    <nav aria-label={`${book.name} chapters`} className="grid grid-cols-6 gap-2 pb-4">
                      {Array.from({ length: book.chapters }, (_, i) => i + 1).map((chapter) => {
                        const isCurrent = book.id === current.bookId && chapter === current.chapter
                        return (
                          <Link
                            key={chapter}
                            to={readerPath(translationId, { bookId: book.id, chapter })}
                            onClick={onClose}
                            aria-current={isCurrent ? 'page' : undefined}
                            aria-label={`${book.name} ${chapter}`}
                            className="flex h-11 items-center justify-center rounded-md bg-surface text-[0.95rem] font-medium hover:bg-accent-tint aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-on-accent"
                          >
                            {chapter}
                          </Link>
                        )
                      })}
                    </nav>
                  )}
                </li>
              )
            })}
        </ul>
      </div>
    </dialog>
  )
}
