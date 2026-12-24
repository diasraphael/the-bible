import { useLiveQuery } from 'dexie-react-hooks'
import { Bookmark, Highlighter, MessageSquare, type LucideIcon } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { Page } from '../../components/page'
import { PageTitle } from '../../components/page-title'
import { getVerses } from '../../db/bible-store'
import type { HighlightColor, VerseRef } from '../../db/database'
import { listBookmarks, listHighlights, listNotes } from '../../db/user-store'
import type { TranslationRecord } from '../../db/database'
import { readerPath, verseTitle } from '../bible/navigation'
import { getReadingTranslation } from '../bible/reading-translation'
import { highlightStyles } from '../reader/highlight-colors'
import { useReadingFontClass } from '../reader/reading-font'

const tabs = [
  { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark, empty: 'Tap a verse while reading and choose Save to keep it here.' },
  { id: 'highlights', label: 'Highlights', icon: Highlighter, empty: 'Tap a verse while reading and pick a color to highlight it.' },
  { id: 'notes', label: 'Notes', icon: MessageSquare, empty: 'Tap a verse while reading and choose Note to write about it.' },
] as const satisfies readonly { id: string; label: string; icon: LucideIcon; empty: string }[]

type TabId = (typeof tabs)[number]['id']

type Item = VerseRef & { id: string; updatedAt: number; color?: HighlightColor; body?: string }

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

/** The Saved tab: everything the user has kept, newest first, each opening its verse in the reader. */
export function LibraryPage() {
  const [params, setParams] = useSearchParams()
  const tab = tabs.find((t) => t.id === params.get('tab')) ?? tabs[0]

  const data = useLiveQuery(async () => {
    const items: Item[] = await (tab.id === 'bookmarks' ? listBookmarks() : tab.id === 'highlights' ? listHighlights() : listNotes())
    const translation = await getReadingTranslation()
    const verses = translation ? await getVerses(translation.id, items) : []
    return { tab: tab.id, translation, items: items.map((item, i) => ({ ...item, text: verses[i]?.text })) }
  }, [tab.id])

  return (
    <Page>
      <PageTitle>Saved</PageTitle>

      <div className="mt-5 flex rounded-md bg-surface p-1" role="group" aria-label="Show">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab.id === t.id}
            onClick={() => setParams(t.id === 'bookmarks' ? {} : { tab: t.id }, { replace: true })}
            className="h-10 flex-1 rounded-[0.6rem] text-sm font-medium text-ink-muted aria-pressed:bg-canvas aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-sm"
          >
            {t.label}
          </button>
        ))}
      </div>

      {data?.tab === tab.id &&
        (data.items.length === 0 ? (
          <Empty icon={tab.icon} title={`No ${tab.label.toLowerCase()} yet`}>
            {tab.empty}
          </Empty>
        ) : (
          <ul className="mt-2" aria-label={tab.label}>
            {data.items.map((item) => (
              <li key={item.id} className="border-b border-line">
                <SavedVerse item={item} translation={data.translation} kind={tab.id} />
              </li>
            ))}
          </ul>
        ))}
    </Page>
  )
}

function SavedVerse({ item, translation, kind }: { item: Item & { text?: string }; translation?: TranslationRecord; kind: TabId }) {
  const translationId = translation?.id
  const fontClass = useReadingFontClass()
  const content = (
    <>
      <span className="flex items-baseline justify-between gap-3">
        <span lang={translation?.language} className="font-semibold">
          {verseTitle(item, translation?.bookNames)}
        </span>
        <span className="text-sm text-ink-muted">{dateFormat.format(item.updatedAt)}</span>
      </span>
      {item.text && (
        <span lang={translation?.language} className={`mt-1.5 line-clamp-3 leading-relaxed text-ink-muted ${fontClass}`}>
          {kind === 'highlights' && item.color ? (
            <span className={`rounded-[0.25em] py-[0.15em] text-ink box-decoration-clone ${highlightStyles[item.color].text}`}>
              {item.text}
            </span>
          ) : (
            item.text
          )}
        </span>
      )}
      {kind === 'notes' && item.body && <span className="mt-2 block border-s-2 border-accent ps-3 whitespace-pre-line">{item.body}</span>}
    </>
  )
  if (!translationId) return <div className="flex flex-col py-4">{content}</div>
  return (
    <Link to={`${readerPath(translationId, item)}#v${item.verse}`} className="flex flex-col py-4 hover:bg-surface/60">
      {content}
    </Link>
  )
}

function Empty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: string }) {
  return (
    <div className="mt-14 flex flex-col items-center text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-surface text-ink-muted">
        <Icon className="size-6" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <p className="mt-4 text-lg font-semibold">{title}</p>
      <p className="mt-1 max-w-xs text-ink-muted">{children}</p>
    </div>
  )
}
