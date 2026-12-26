import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { books, type BookId, type Testament } from '../bible/books'
import { bookName, getBook, readerPath, type ChapterRef } from '../bible/navigation'
import { useBookNames } from '../bible/use-book-names'

/**
 * The book list for wide screens: the books down the side, and the chosen book's chapters in a
 * large grid beside them, so nothing opens and closes. Phones use the reader's `BookList`.
 */
export function BookBrowser({ translationId, current }: { translationId: string; current?: ChapterRef }) {
  const [chosen, setChosen] = useState<BookId>(current?.bookId ?? 'GEN')
  const [testament, setTestament] = useState<Testament>(() => getBook(chosen).testament)
  const names = useBookNames(translationId)
  const book = getBook(chosen)
  const name = bookName(chosen, names)

  return (
    <div className="mt-2 grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start gap-6">
      <div className="sticky top-6 flex max-h-[calc(100dvh-3rem)] flex-col rounded-[1.375rem] border border-line p-2">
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
        <ul className="mt-2 overflow-y-auto overscroll-contain" aria-label={testament === 'OT' ? 'Old Testament books' : 'New Testament books'}>
          {books
            .filter((b) => b.testament === testament)
            .map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  aria-pressed={b.id === chosen}
                  onClick={() => setChosen(b.id)}
                  className="group flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-3 text-start text-lg hover:bg-surface aria-pressed:bg-accent-tint aria-pressed:font-medium aria-pressed:text-accent"
                >
                  {bookName(b.id, names)}
                  <ChevronRight
                    className="size-4.5 flex-none text-ink-muted opacity-0 group-hover:opacity-100 group-aria-pressed:text-accent group-aria-pressed:opacity-100"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </button>
              </li>
            ))}
        </ul>
      </div>

      <section aria-labelledby="chosen-book" className="rounded-[1.375rem] bg-surface p-6">
        <p className="text-xs font-semibold tracking-widest text-ink-muted uppercase">
          {book.testament === 'OT' ? 'Old Testament' : 'New Testament'}
        </p>
        <h2 id="chosen-book" className="mt-1.5 text-3xl font-medium tracking-tight">
          {name}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          {book.chapters} {book.chapters === 1 ? 'chapter' : 'chapters'}
        </p>
        <nav aria-label={`${name} chapters`} className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-2">
          {Array.from({ length: book.chapters }, (_, i) => i + 1).map((chapter) => {
            const isCurrent = chosen === current?.bookId && chapter === current.chapter
            return (
              <Link
                key={chapter}
                to={readerPath(translationId, { bookId: chosen, chapter })}
                aria-current={isCurrent ? 'page' : undefined}
                aria-label={`${name} ${chapter}`}
                className="flex h-12 items-center justify-center rounded-md bg-canvas text-[0.95rem] font-medium hover:bg-accent-tint hover:text-accent aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-on-accent"
              >
                {chapter}
              </Link>
            )
          })}
        </nav>
      </section>
    </div>
  )
}
