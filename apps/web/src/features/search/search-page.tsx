import { languageProps } from '../bible/text-direction'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, Search } from 'lucide-react'
import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getChapterVerses, listTranslations } from '../../db/bible-store'
import type { TranslationRecord } from '../../db/database'
import { getLastReadingProgress } from '../../db/user-store'
import type { BookId } from '../bible/books'
import { bookName, chapterTitle, getBook, readerPath, verseTitle } from '../bible/navigation'
import { Page } from '../../components/page'
import { useBreakpoint } from '../../lib/use-media-query'
import { BookList } from '../reader/book-list'
import { BookBrowser } from './book-browser'
import { parseReference, type Reference } from './reference'
import { loadSearchable } from './searchable'
import {
  countByBook,
  highlightParts,
  searchVerses,
  termsOf,
  type PreparedTranslation,
  type SearchableVerse,
} from './text-search'

/**
 * Search tab, the design's "Find a passage": one box for references (`John 3:16`) and words
 * (`love God`). With nothing typed it shows the book list. The query lives in the URL (`?q=`),
 * so Back returns to the results. Works offline: everything comes from the local database.
 */
export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const deferredQuery = useDeferredValue(query.trim())

  const translations = useLiveQuery(async () => {
    const [installed, progress] = await Promise.all([listTranslations(), getLastReadingProgress()])
    return { installed, preferred: progress?.translationId, progress }
  })
  const wide = useBreakpoint('lg')
  const chosen = params.get('t')
  const translation =
    translations?.installed.find((t) => t.id === chosen) ??
    translations?.installed.find((t) => t.id === translations.preferred) ??
    translations?.installed[0]

  const searchable = useSearchable(translation)

  function update(next: { q?: string; t?: string }) {
    const merged = new URLSearchParams(params)
    for (const [key, value] of Object.entries(next)) {
      if (value) merged.set(key, value)
      else merged.delete(key)
    }
    setParams(merged, { replace: true })
  }

  return (
    // Phones and tablets: one column. Wide screens: the books beside their chapters, and the
    // results beside a list of the books they are in.
    <Page className="gap-3.5">
      <h1 className="text-4xl font-medium tracking-tight">Find a passage</h1>

      <form role="search" onSubmit={(event) => event.preventDefault()} className="relative">
        <Search
          className="pointer-events-none absolute start-4 top-4 size-5 text-ink-muted"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => update({ q: event.target.value })}
          aria-label="Search words or a reference"
          placeholder="Search words or a reference"
          enterKeyHint="search"
          autoComplete="off"
          className="h-13 w-full rounded-[1rem] border border-line bg-canvas ps-11.5 pe-4 text-base outline-accent placeholder:text-ink-muted focus:outline-2"
        />
      </form>

      {translation && translations && translations.installed.length > 1 && (
        <TranslationChoice installed={translations.installed} current={translation} onChange={(t) => update({ t })} />
      )}

      {translation &&
        (deferredQuery ? (
          <Results
            key={`${translation.id}:${deferredQuery}`}
            query={deferredQuery}
            translation={translation}
            searchable={searchable}
            wide={wide}
          />
        ) : wide ? (
          <BookBrowser
            key={translation.id}
            translationId={translation.id}
            current={translations?.progress?.translationId === translation.id ? translations.progress : undefined}
          />
        ) : (
          <BookList translationId={translation.id} />
        ))}
    </Page>
  )
}

function TranslationChoice({
  installed,
  current,
  onChange,
}: {
  installed: TranslationRecord[]
  current: TranslationRecord
  onChange: (id: string) => void
}) {
  return (
    <fieldset className="flex items-center gap-2">
      <legend className="sr-only">Translation</legend>
      {installed.map((t) => (
        <label
          key={t.id}
          className="flex h-10 cursor-pointer items-center rounded-full bg-surface px-4 text-sm font-medium has-checked:bg-accent-tint has-checked:font-semibold has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-accent"
        >
          <input
            type="radio"
            name="search-translation"
            checked={t.id === current.id}
            onChange={() => onChange(t.id)}
            className="sr-only"
          />
          <span aria-label={t.name}>{t.abbreviation}</span>
        </label>
      ))}
    </fieldset>
  )
}

const pageSize = 50

/** The translation's verses in memory, loaded once per translation: null while loading, 'failed' on error. */
function useSearchable(translation: TranslationRecord | undefined): PreparedTranslation | null | 'failed' {
  const [state, setState] = useState<{ key: string; verses: PreparedTranslation | 'failed' } | null>(null)
  const key = translation ? `${translation.id}@${translation.downloadedAt}` : ''
  useEffect(() => {
    if (!translation) return
    let current = true
    loadSearchable(translation).then(
      (verses) => current && setState({ key, verses }),
      () => current && setState({ key, verses: 'failed' }),
    )
    return () => {
      current = false
    }
  }, [translation, key])
  return state?.key === key ? state.verses : null
}

function Results({
  query,
  translation,
  searchable,
  wide,
}: {
  query: string
  translation: TranslationRecord
  searchable: PreparedTranslation | null | 'failed'
  wide: boolean
}) {
  const parsed = parseReference(query, translation.bookNames)
  const [limit, setLimit] = useState(pageSize)
  // Wide screens can narrow the results to one book.
  const [book, setBook] = useState<BookId | null>(null)
  const failed = searchable === 'failed'
  const prepared = failed ? null : searchable

  const matches = useMemo(() => (prepared ? searchVerses(prepared, query) : null), [prepared, query])
  const terms = useMemo(() => termsOf(query), [query])
  const shown = wide && book ? (matches ?? []).filter((verse) => verse.bookId === book) : (matches ?? [])
  const showBooks = wide && matches && matches.length > 0

  return (
    <div className="mt-2 flex flex-col gap-4">
      {parsed && (parsed.ok ? <ReferenceCard reference={parsed.reference} translation={translation} /> : <Notice>{parsed.message}</Notice>)}

      {failed && <Notice>Search isn't available right now. Try reloading the app.</Notice>}
      {!failed && !matches && <p className="text-ink-muted">Searching…</p>}
      {matches && matches.length === 0 && !parsed?.ok && (
        <Notice>
          No verses in {translation.abbreviation} contain “{query}”. Check the spelling, or try fewer words.
        </Notice>
      )}
      {matches && matches.length > 0 && (
        <section aria-labelledby="results-heading">
          <h2 id="results-heading" className="text-sm text-ink-muted" aria-live="polite">
            {matches.length.toLocaleString('en-US')} {matches.length === 1 ? 'verse' : 'verses'} in{' '}
            {translation.abbreviation}
          </h2>
          <div className={showBooks ? 'mt-3 grid grid-cols-[14rem_minmax(0,1fr)] items-start gap-8' : ''}>
            {showBooks && (
              <BookFilter
                counts={countByBook(matches)}
                total={matches.length}
                chosen={book}
                names={translation.bookNames}
                language={translation.language}
                onChoose={(next) => {
                  setBook(next)
                  setLimit(pageSize)
                }}
              />
            )}
            <div>
              <ol className={showBooks ? '-mt-3' : 'mt-1'}>
                {shown.slice(0, limit).map((verse) => (
                  <ResultRow key={`${verse.bookId}${verse.chapter}:${verse.verse}`} verse={verse} terms={terms} translation={translation} />
                ))}
              </ol>
              {shown.length > limit && (
                <button
                  type="button"
                  onClick={() => setLimit((n) => n + pageSize * 2)}
                  className="mt-4 h-11 w-full rounded-full bg-surface text-sm font-semibold hover:bg-accent-tint"
                >
                  Show more ({(shown.length - limit).toLocaleString('en-US')} left)
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

/** Wide screens: the books the results are in, with how many each has; choosing one narrows the list. */
function BookFilter({
  counts,
  total,
  chosen,
  names,
  language,
  onChoose,
}: {
  counts: { bookId: BookId; count: number }[]
  total: number
  chosen: BookId | null
  names: TranslationRecord['bookNames']
  language?: string
  onChoose: (book: BookId | null) => void
}) {
  const rows: { id: BookId | null; label: string; count: number }[] = [
    { id: null, label: 'All books', count: total },
    ...counts.map(({ bookId, count }) => ({ id: bookId, label: bookName(bookId, names), count })),
  ]
  return (
    <nav aria-label="Books with results" {...languageProps(language)} className="sticky top-6 max-h-[calc(100dvh-3rem)] overflow-y-auto overscroll-contain">
      <ul className="flex flex-col gap-0.5">
        {rows.map((row) => (
          <li key={row.id ?? 'all'}>
            <button
              type="button"
              aria-pressed={chosen === row.id}
              onClick={() => onChoose(row.id)}
              className="flex min-h-10 w-full items-center justify-between gap-3 rounded-md px-3 text-start text-sm hover:bg-surface aria-pressed:bg-accent-tint aria-pressed:font-semibold aria-pressed:text-accent"
            >
              <span>{row.label}</span>
              <span className="text-xs text-ink-muted tabular-nums">{row.count.toLocaleString('en-US')}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function ResultRow({ verse, terms, translation }: { verse: SearchableVerse; terms: string[]; translation: TranslationRecord }) {
  return (
    <li className="border-b border-line">
      <Link to={`${readerPath(translation.id, verse)}#v${verse.verse}`} {...languageProps(translation.language)} className="block py-3 hover:bg-surface">
        <span className="block text-sm font-semibold text-accent">{verseTitle(verse, translation.bookNames)}</span>
        <span className="mt-0.5 block leading-relaxed">
          {highlightParts(verse.text, terms).map((part, index) =>
            part.match ? (
              <mark key={index} className="rounded-sm bg-accent-tint px-0.5 text-ink">
                {part.text}
              </mark>
            ) : (
              part.text
            ),
          )}
        </span>
      </Link>
    </li>
  )
}

/** "Go to John 3:16", with the verse text; or why the verse doesn't exist. */
function ReferenceCard({ reference, translation }: { reference: Reference; translation: TranslationRecord }) {
  const chapter = reference.kind === 'book' ? 1 : reference.chapter
  const verses = useLiveQuery(
    () => getChapterVerses(translation.id, reference.bookId, chapter),
    [translation.id, reference.bookId, chapter],
  )
  const ref = { bookId: reference.bookId, chapter }

  if (reference.kind === 'verse' && verses && reference.verse > verses.length) {
    return (
      <Notice>
        {chapterTitle(ref, translation.bookNames)} has {verses.length} verses.
      </Notice>
    )
  }
  const verseText = reference.kind === 'verse' ? verses?.[reference.verse - 1]?.text : undefined
  const title =
    reference.kind === 'book'
      ? bookName(reference.bookId, translation.bookNames)
      : reference.kind === 'chapter'
        ? chapterTitle(ref, translation.bookNames)
        : verseTitle({ ...ref, verse: reference.verse }, translation.bookNames)
  const to = `${readerPath(translation.id, ref)}${reference.kind === 'verse' ? `#v${reference.verse}` : ''}`

  return (
    <Link to={to} {...languageProps(translation.language)} className="group block rounded-[1.375rem] bg-accent p-5 text-on-accent lg:p-7">
      <span className="flex items-center justify-between gap-3">
        <span className="text-2xl font-medium lg:text-3xl">{title}</span>
        <ArrowRight className="size-6 flex-none transition-transform group-hover:translate-x-0.5" strokeWidth={2} aria-hidden="true" />
      </span>
      {verseText && <span className="mt-2 block leading-relaxed opacity-90 lg:mt-3 lg:max-w-3xl lg:text-lg">{verseText}</span>}
      {reference.kind === 'book' && (
        <span className="mt-1 block text-sm opacity-85">
          {getBook(reference.bookId).chapters} chapters · opens at chapter 1
        </span>
      )}
    </Link>
  )
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="rounded-lg bg-surface p-4 text-ink">
      {children}
    </p>
  )
}
