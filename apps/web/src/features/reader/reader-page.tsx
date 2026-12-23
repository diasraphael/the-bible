import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router'
import { getChapter, listTranslations } from '../../db/bible-store'
import {
  getChapterBookmarks,
  getChapterHighlights,
  getChapterNotes,
  getLastReadingProgress,
  saveReadingProgress,
} from '../../db/user-store'
import { chapterTitle, getBook, parseChapterRef, readerPath, type ChapterRef } from '../bible/navigation'
import { BookPicker } from './book-picker'
import { ChapterPager } from './chapter-pager'
import { ChapterText, type VerseMarks } from './chapter-text'
import { scrollToVerse, useReadingPosition } from './reading-position'
import { ReaderToolbar } from './reader-toolbar'
import { useTextSize } from './text-size'
import { VerseActions } from './verse-actions'

const genesis1: ChapterRef = { bookId: 'GEN', chapter: 1 }

/** `/read`: reopen where the user last was, else Genesis 1 in a downloaded translation. */
export function ReadRedirect() {
  const target = useLiveQuery(async () => {
    const [progress, installed] = await Promise.all([getLastReadingProgress(), listTranslations()])
    const ids = installed.map((t) => t.id)
    if (progress && ids.includes(progress.translationId)) return readerPath(progress.translationId, progress)
    const translationId = ids.includes('kjv') ? 'kjv' : ids[0]
    return translationId ? readerPath(translationId, genesis1) : '/'
  })
  return target ? <Navigate to={target} replace /> : null
}

/** `/read/:translation/:book/:chapter`, e.g. `/read/kjv/jhn/3`. */
export function ReaderPage() {
  const params = useParams()
  const translationId = params.translation ?? ''
  const ref = parseChapterRef(params.book, params.chapter)
  const bookId = ref?.bookId
  const chapterNumber = ref?.chapter

  const installed = useLiveQuery(listTranslations)
  // undefined while loading, null when the chapter is not stored.
  const chapter = useLiveQuery(
    async () => (bookId && chapterNumber ? ((await getChapter(translationId, bookId, chapterNumber)) ?? null) : null),
    [translationId, bookId, chapterNumber],
  )
  const textSize = useTextSize()
  const [pickerOpen, setPickerOpen] = useState(false)

  const translation = installed?.find((t) => t.id === translationId)
  const title = ref ? chapterTitle(ref) : null

  const { hash } = useLocation()
  const targetVerse = Number(/^#v(\d+)$/.exec(hash)?.[1]) || null
  const textRef = useRef<HTMLDivElement>(null)
  // Set once the chapter's text is on screen, so positioning runs once per chapter (and per #vN).
  const shown = chapter && translation ? `${translationId}/${bookId}/${chapterNumber}` : null

  // Open a chapter at the top, or at the verse in the URL (`#v4`, used by Continue reading),
  // and make that the place to continue reading from.
  useEffect(() => {
    if (!shown || !bookId || !chapterNumber) return
    const verse = targetVerse && scrollToVerse(targetVerse) ? targetVerse : 1
    if (verse === 1) window.scrollTo(0, 0)
    void saveReadingProgress(translationId, { bookId, chapter: chapterNumber, verse })
  }, [shown, targetVerse, translationId, bookId, chapterNumber])

  // Highlights, bookmarks and notes of this chapter, by verse.
  const marks = useLiveQuery(async () => {
    if (!bookId || !chapterNumber) return undefined
    const [highlights, bookmarks, notes] = await Promise.all([
      getChapterHighlights(bookId, chapterNumber),
      getChapterBookmarks(bookId, chapterNumber),
      getChapterNotes(bookId, chapterNumber),
    ])
    const byVerse = new Map<number, VerseMarks>()
    const mark = (verse: number, add: VerseMarks) => byVerse.set(verse, { ...byVerse.get(verse), ...add })
    for (const h of highlights) mark(h.verse, { highlight: h.color })
    for (const b of bookmarks) mark(b.verse, { bookmarked: true })
    for (const n of notes) mark(n.verse, { note: true })
    return byVerse
  }, [bookId, chapterNumber])

  // The selected verse belongs to the chapter it was chosen in, so it clears on leaving it.
  const [selection, setSelection] = useState<{ chapter: string; verse: number } | null>(null)
  const selectedVerse = shown && selection?.chapter === shown ? selection.verse : null
  const selectVerse = useCallback((verse: number | null) => setSelection(verse && shown ? { chapter: shown, verse } : null), [shown])
  const closeActions = useCallback(() => setSelection(null), [])

  // Then follow the verse at the top of the screen as the user scrolls.
  useReadingPosition(textRef, translationId, shown && bookId ? bookId : null, chapterNumber ?? 0)

  useEffect(() => {
    if (title && translation) document.title = `${title} (${translation.abbreviation}) · The Bible`
    return () => {
      document.title = 'The Bible'
    }
  }, [title, translation])

  if (!ref) {
    return (
      <Problem title="Chapter not found">
        There is no such book or chapter. <Link to="/read">Go to the reader</Link>
      </Problem>
    )
  }
  if (!installed) return null
  if (!translation) {
    const other = installed[0]
    return (
      <Problem title={`${translationId.toUpperCase()} is not on this device`}>
        Download it from <Link to="/you">You</Link>
        {other && (
          <>
            , or read <Link to={readerPath(other.id, ref)}>{chapterTitle(ref)} in {other.abbreviation}</Link>
          </>
        )}
        .
      </Problem>
    )
  }

  const book = getBook(ref.bookId)
  return (
    // On desktop the verse actions panel takes the right side, so the page makes room for it.
    <div className={selectedVerse ? 'lg:pe-[21.25rem]' : undefined}>
      <ReaderToolbar current={ref} translation={translation} installed={installed} onOpenPicker={() => setPickerOpen(true)} />
      <article
        className={`mx-auto w-full max-w-[42.5rem] px-7 pt-10 md:px-10 md:pt-12 ${selectedVerse ? 'pb-[24rem] lg:pb-12' : 'pb-12'}`}
        aria-labelledby="chapter-title"
      >
        <p className="text-[0.8125rem] font-semibold tracking-widest text-label uppercase">{book.name}</p>
        <h1 id="chapter-title" className="mt-1.5 mb-7 text-[2.375rem] leading-[1.1] font-medium tracking-tight">
          {title}
        </h1>
        <div ref={textRef} style={{ fontSize: `${textSize}px` }}>
          {chapter === undefined ? null : chapter === null ? (
            <p className="text-ink-muted">This chapter could not be loaded. Try removing and downloading the translation again from You.</p>
          ) : (
            <ChapterText blocks={chapter.blocks} marks={marks} selected={selectedVerse} onSelectVerse={selectVerse} />
          )}
        </div>
        <ChapterPager current={ref} translationId={translationId} onOpenPicker={() => setPickerOpen(true)} />
      </article>
      {selectedVerse && (
        <VerseActions translation={translation} verseRef={{ ...ref, verse: selectedVerse }} onClose={closeActions} />
      )}
      {pickerOpen && <BookPicker translationId={translationId} current={ref} onClose={() => setPickerOpen(false)} />}
    </div>
  )
}

function Problem({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-xl p-6 md:p-8">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-3 text-ink-muted [&_a]:font-semibold [&_a]:text-accent [&_a]:underline">{children}</p>
    </div>
  )
}
