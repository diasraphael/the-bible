import { ChevronDown, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { books, type BookId, type Testament } from '../bible/books'
import { bookName, getBook, readerPath, type ChapterRef } from '../bible/navigation'
import { useBookNames } from '../bible/use-book-names'

/**
 * The design's book list: Old / New Testament, then the books, where the open book shows a
 * grid of its chapters. Used by the reader's "Find a passage" dialog and by the Search page.
 */
export function BookList({
  translationId,
  current,
  onSelect,
  listClassName = '',
}: {
  translationId: string
  /** The chapter being read: its book starts open and the chapter is marked. */
  current?: ChapterRef
  onSelect?: () => void
  listClassName?: string
}) {
  const [testament, setTestament] = useState<Testament>(current ? getBook(current.bookId).testament : 'OT')
  const [expanded, setExpanded] = useState<BookId | null>(current?.bookId ?? null)
  const names = useBookNames(translationId)

  return (
    <>
      <div className="flex rounded-md bg-surface p-1" role="group" aria-label="Testament">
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

      <ul className={`mt-2 ${listClassName}`}>
        {books
          .filter((book) => book.testament === testament)
          .map((book) => {
            const isOpen = expanded === book.id
            const name = bookName(book.id, names)
            return (
              <li key={book.id} data-book={book.id} className="border-b border-line">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpanded(isOpen ? null : book.id)}
                  className="flex min-h-13 w-full items-center justify-between text-start text-xl aria-expanded:font-medium aria-expanded:text-accent"
                >
                  {name}
                  {isOpen ? (
                    <ChevronDown className="size-5 flex-none" strokeWidth={2.25} aria-hidden="true" />
                  ) : (
                    <ChevronRight className="size-5 flex-none text-ink-muted" strokeWidth={2} aria-hidden="true" />
                  )}
                </button>
                {isOpen && (
                  <nav aria-label={`${name} chapters`} className="grid grid-cols-6 gap-2 pb-4">
                    {Array.from({ length: book.chapters }, (_, i) => i + 1).map((chapter) => {
                      const isCurrent = book.id === current?.bookId && chapter === current.chapter
                      return (
                        <Link
                          key={chapter}
                          to={readerPath(translationId, { bookId: book.id, chapter })}
                          onClick={onSelect}
                          aria-current={isCurrent ? 'page' : undefined}
                          aria-label={`${name} ${chapter}`}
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
    </>
  )
}
