import { useLiveQuery } from 'dexie-react-hooks'
import { Bookmark, ChevronRight, Share, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { getVerse, listTranslations } from '../../db/bible-store'
import { getBookmark, getLastReadingProgress, removeBookmark, saveBookmark } from '../../db/user-store'
import { chapterTitle, readerPath, verseTitle } from '../bible/navigation'
import { InstallHint } from '../pwa/install-hint'
import { verseForDate } from './verse-of-the-day'

const dateFormat = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

export function TodayPage() {
  // Read once when the page opens; the verse of the day follows this date.
  const [today] = useState(() => new Date())
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 px-5 pt-7 pb-10 md:px-8 md:pt-10">
      <header className="flex items-start justify-between">
        <div>
          <p className="text-sm text-ink-muted">{dateFormat.format(today)}</p>
          <h1 className="mt-1 text-4xl font-medium tracking-tight">Today</h1>
        </div>
        <Link
          to="/you"
          aria-label="Settings"
          className="flex size-11 items-center justify-center rounded-full border border-line hover:bg-surface"
        >
          <SlidersHorizontal className="size-5.5" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </header>
      <ContinueReading />
      <VerseOfTheDay date={today} />
      <InstallHint />
    </div>
  )
}

function ContinueReading() {
  const data = useLiveQuery(async () => {
    const [progress, installed] = await Promise.all([getLastReadingProgress(), listTranslations()])
    const translation = installed.find((t) => t.id === progress?.translationId)
    return { progress: translation ? progress : undefined, translation, first: installed[0] }
  })
  if (!data) return <div className="h-52" aria-hidden="true" />

  const { progress, translation, first } = data
  const label = progress ? 'Continue reading' : 'Start reading'
  const title = progress ? chapterTitle(progress) : 'Genesis 1'
  const detail = progress
    ? `${translation!.name} · Verse ${progress.verse}`
    : `${first?.name ?? 'Your Bible'} · In the beginning`
  const to = progress
    ? `${readerPath(progress.translationId, progress)}${progress.verse > 1 ? `#v${progress.verse}` : ''}`
    : '/read'

  return (
    <Link to={to} className="group block rounded-[1.375rem] bg-accent p-5.5 text-on-accent">
      <p className="text-xs font-semibold tracking-widest uppercase opacity-80">{label}</p>
      <p className="mt-2.5 text-[2.375rem] leading-[1.1] font-medium">{title}</p>
      <p className="mt-1.5 text-sm opacity-90">{detail}</p>
      <span className="mt-4.5 inline-flex h-11 items-center gap-2 rounded-full bg-canvas px-4.5 text-sm font-semibold text-accent group-hover:bg-surface">
        {progress ? 'Resume' : 'Start'}
        <ChevronRight className="size-4" strokeWidth={2.25} aria-hidden="true" />
      </span>
    </Link>
  )
}

function VerseOfTheDay({ date }: { date: Date }) {
  const ref = verseForDate(date)
  const data = useLiveQuery(async () => {
    const [progress, installed, bookmark] = await Promise.all([getLastReadingProgress(), listTranslations(), getBookmark(ref)])
    // Show it in the translation the user reads, else the first one on the device.
    const translation = installed.find((t) => t.id === progress?.translationId) ?? installed[0]
    const verse = translation && (await getVerse(translation.id, ref))
    return { translation, text: verse?.text, bookmarked: Boolean(bookmark) }
  }, [ref.bookId, ref.chapter, ref.verse])
  const [shareNote, setShareNote] = useState<string | null>(null)

  if (!data?.translation || !data.text) return null
  const { translation, text, bookmarked } = data
  const reference = verseTitle(ref)

  async function share() {
    const message = `“${text}” ${reference} (${translation.abbreviation})`
    try {
      if (navigator.share) {
        await navigator.share({ text: message })
      } else {
        await navigator.clipboard.writeText(message)
        setShareNote('Copied')
        setTimeout(() => setShareNote(null), 2000)
      }
    } catch (error) {
      // Closing the share sheet is not an error.
      if ((error as Error).name !== 'AbortError') setShareNote("Couldn't share")
    }
  }

  return (
    <section aria-labelledby="votd-label" className="rounded-[1.375rem] border border-line bg-surface px-5 pt-5 pb-3.5">
      <h2 id="votd-label" className="text-xs font-semibold tracking-widest text-label uppercase">
        Verse of the day
      </h2>
      <blockquote className="mt-3 text-xl leading-normal">
        <Link to={`${readerPath(translation.id, ref)}#v${ref.verse}`} className="hover:text-accent">
          {text}
        </Link>
      </blockquote>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink-muted">
          {reference}
          <span className="sr-only"> ({translation.name})</span>
        </p>
        <div className="flex items-center gap-1">
          {shareNote && (
            <span role="status" className="text-sm text-ink-muted">
              {shareNote}
            </span>
          )}
          <button
            type="button"
            onClick={() => void (bookmarked ? removeBookmark(ref) : saveBookmark(ref))}
            aria-pressed={bookmarked}
            aria-label={bookmarked ? `Remove bookmark from ${reference}` : `Bookmark ${reference}`}
            className="flex size-11 items-center justify-center rounded-full hover:bg-canvas aria-pressed:text-accent"
          >
            <Bookmark
              className="size-5.5"
              strokeWidth={1.75}
              fill={bookmarked ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={() => void share()}
            aria-label={`Share ${reference}`}
            className="flex size-11 items-center justify-center rounded-full hover:bg-canvas"
          >
            <Share className="size-5.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  )
}
