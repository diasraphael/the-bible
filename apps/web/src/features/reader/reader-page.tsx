import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { getChapter, listTranslations } from '../../db/bible-store'
import { getLastReadingProgress, saveReadingProgress } from '../../db/user-store'
import { chapterTitle, getBook, parseChapterRef, readerPath, type ChapterRef } from '../bible/navigation'
import { BookPicker } from './book-picker'
import { ChapterPager } from './chapter-pager'
import { ChapterText } from './chapter-text'
import { ReaderToolbar } from './reader-toolbar'
import { useTextSize } from './text-size'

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

  // A new chapter starts at the top, and becomes the place to continue reading from.
  useEffect(() => {
    if (!bookId || !chapterNumber || !translation) return
    window.scrollTo(0, 0)
    void saveReadingProgress(translationId, { bookId, chapter: chapterNumber, verse: 1 })
  }, [translationId, translation, bookId, chapterNumber])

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
    <>
      <ReaderToolbar current={ref} translation={translation} installed={installed} onOpenPicker={() => setPickerOpen(true)} />
      <article className="mx-auto w-full max-w-[42.5rem] px-7 pt-10 pb-12 md:px-10 md:pt-12" aria-labelledby="chapter-title">
        <p className="text-[0.8125rem] font-semibold tracking-widest text-label uppercase">{book.name}</p>
        <h1 id="chapter-title" className="mt-1.5 mb-7 text-[2.375rem] leading-[1.1] font-medium tracking-tight">
          {title}
        </h1>
        <div style={{ fontSize: `${textSize}px` }}>
          {chapter === undefined ? null : chapter === null ? (
            <p className="text-ink-muted">This chapter could not be loaded. Try removing and downloading the translation again from You.</p>
          ) : (
            <ChapterText blocks={chapter.blocks} />
          )}
        </div>
        <ChapterPager current={ref} translationId={translationId} onOpenPicker={() => setPickerOpen(true)} />
      </article>
      {pickerOpen && <BookPicker translationId={translationId} current={ref} onClose={() => setPickerOpen(false)} />}
    </>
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
