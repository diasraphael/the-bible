import { useLiveQuery } from 'dexie-react-hooks'
import { Bookmark, ChevronRight, Settings, Share } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { getVerse, listTranslations } from '../../db/bible-store'
import { getBookmark, getLastReadingProgress, removeBookmark, saveBookmark } from '../../db/user-store'
import { chapterTitle, readerPath, verseTitle } from '../bible/navigation'
import { getReadingTranslation } from '../bible/reading-translation'
import { shareText, verseMessage } from '../bible/share-verse'
import { UpdateNotice } from '../download/update-notice'
import { InstallHint } from '../pwa/install-hint'
import { useReadingFontClass } from '../reader/reading-font'
import { RecentlySaved } from './recently-saved'
import { verseForDate } from './verse-of-the-day'

const dateFormat = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

export function TodayPage() {
  // Read once when the page opens; the verse of the day follows this date.
  const [today] = useState(() => new Date())
  return (
    // Phones and tablets: one column. Wide screens: Continue reading and the verse of the day side
    // by side, then the verses saved most recently.
    <div className="mx-auto flex max-w-xl flex-col gap-4 px-5 pt-7 pb-10 md:px-8 md:pt-10 lg:grid lg:max-w-5xl lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-5 lg:px-10 lg:pt-12">
      <header className="flex items-start justify-between lg:col-span-2 lg:mb-2">
        <div>
          <p className="text-sm text-ink-muted">{dateFormat.format(today)}</p>
          <h1 className="mt-1 text-4xl font-medium tracking-tight">Today</h1>
        </div>
        <Link
          to="/you"
          aria-label="Settings"
          className="flex size-11 items-center justify-center rounded-full border border-line hover:bg-surface"
        >
          <Settings className="size-5.5" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </header>
      <div className="empty:hidden lg:col-span-2">
        <UpdateNotice />
      </div>
      <ContinueReading />
      <VerseOfTheDay date={today} />
      <RecentlySaved />
      <div className="empty:hidden lg:col-span-2">
        <InstallHint />
      </div>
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
  const title = progress ? chapterTitle(progress, translation?.bookNames) : chapterTitle({ bookId: 'GEN', chapter: 1 }, first?.bookNames)
  const titleLanguage = (progress ? translation : first)?.language
  const detail = progress
    ? `${translation!.name} · Verse ${progress.verse}`
    : `${first?.name ?? 'Your Bible'} · In the beginning`
  const to = progress
    ? `${readerPath(progress.translationId, progress)}${progress.verse > 1 ? `#v${progress.verse}` : ''}`
    : '/read'

  return (
    <Link to={to} className="group block rounded-[1.375rem] bg-accent p-5.5 text-on-accent lg:flex lg:flex-col lg:items-start lg:p-7">
      <p className="text-xs font-semibold tracking-widest uppercase opacity-80">{label}</p>
      <p lang={titleLanguage} className="mt-2.5 text-[2.375rem] leading-[1.1] font-medium lg:text-5xl">
        {title}
      </p>
      <p className="mt-1.5 text-sm opacity-90 lg:mb-6">{detail}</p>
      <span className="mt-4.5 inline-flex h-11 items-center gap-2 rounded-full bg-canvas px-4.5 text-sm font-semibold text-accent group-hover:bg-surface lg:mt-auto">
        {progress ? 'Resume' : 'Start'}
        <ChevronRight className="size-4" strokeWidth={2.25} aria-hidden="true" />
      </span>
    </Link>
  )
}

function VerseOfTheDay({ date }: { date: Date }) {
  const fontClass = useReadingFontClass()
  const day = verseForDate(date)
  const data = useLiveQuery(async () => {
    const translation = await getReadingTranslation()
    if (!translation) return { translation }
    // A translation that combines verses (Tamil TCV joins Psalm 1:1–2) keeps the text under the
    // first: show that verse, labelled with the whole range.
    let verse = day.verse
    let text = (await getVerse(translation.id, day))?.text
    while (!text && verse > 1) text = (await getVerse(translation.id, { ...day, verse: --verse }))?.text
    const ref = { ...day, verse, through: day.verse }
    const bookmark = await getBookmark(ref)
    return { translation, text, ref, bookmarked: Boolean(bookmark) }
  }, [day.bookId, day.chapter, day.verse])
  const [shareNote, setShareNote] = useState<string | null>(null)

  if (!data?.translation || !data.text) return null
  const { translation, text, ref, bookmarked } = data
  const reference = verseTitle(ref, translation.bookNames)

  async function share() {
    const result = await shareText(verseMessage(text, ref, translation))
    if (result === 'copied') {
      setShareNote('Copied')
      setTimeout(() => setShareNote(null), 2000)
    } else if (result === 'failed') {
      setShareNote("Couldn't share")
    }
  }

  return (
    <section aria-labelledby="votd-label" className="rounded-[1.375rem] border border-line bg-surface px-5 pt-5 pb-3.5 lg:flex lg:flex-col lg:px-7 lg:pt-7">
      <h2 id="votd-label" className="text-xs font-semibold tracking-widest text-label uppercase">
        Verse of the day
      </h2>
      <blockquote lang={translation.language} className={`mt-3 text-xl leading-normal lg:mt-4 lg:mb-6 lg:text-2xl lg:leading-snug ${fontClass}`}>
        <Link to={`${readerPath(translation.id, ref)}#v${ref.verse}`} className="hover:text-accent">
          {text}
        </Link>
      </blockquote>
      <div className="mt-2.5 flex items-center justify-between gap-2 lg:mt-auto">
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
