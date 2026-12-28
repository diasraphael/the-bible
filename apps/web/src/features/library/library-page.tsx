import { useLiveQuery } from 'dexie-react-hooks'
import { Bookmark, ChevronDown, Highlighter, MessageSquare, type LucideIcon } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { Page } from '../../components/page'
import { PageTitle } from '../../components/page-title'
import { getVerses } from '../../db/bible-store'
import type { HighlightColor, VerseRef } from '../../db/database'
import { listBookmarks, listHighlights, listNotes } from '../../db/user-store'
import type { TranslationRecord } from '../../db/database'
import { bookName, readerPath, verseTitle } from '../bible/navigation'
import { getReadingTranslation } from '../bible/reading-translation'
import { highlightStyles } from '../reader/highlight-colors'
import { useReadingFontClass } from '../reader/reading-font'
import { groupByBook } from './group-by-book'

const tabs = [
  { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark, empty: 'Tap a verse while reading and choose Save to keep it here.' },
  { id: 'highlights', label: 'Highlights', icon: Highlighter, empty: 'Tap a verse while reading and pick a color to highlight it.' },
  { id: 'notes', label: 'Notes', icon: MessageSquare, empty: 'Tap a verse while reading and choose Note to write about it.' },
] as const satisfies readonly { id: string; label: string; icon: LucideIcon; empty: string }[]

type TabId = (typeof tabs)[number]['id']

type Item = VerseRef & { id: string; updatedAt: number; color?: HighlightColor; body?: string }

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

/**
 * The Saved tab: everything the user has kept, grouped by book in Bible order (each book opens and
 * closes), verses by chapter then verse, each opening its verse in the reader.
 */
export function LibraryPage() {
  const [params, setParams] = useSearchParams()
  const tab = tabs.find((t) => t.id === params.get('tab')) ?? tabs[0]

  const data = useLiveQuery(async () => {
    const items: Item[] = await (tab.id === 'bookmarks' ? listBookmarks() : tab.id === 'highlights' ? listHighlights() : listNotes())
    const translation = await getReadingTranslation()
    const verses = translation ? await getVerses(translation.id, items) : []
    return { tab: tab.id, translation, items: items.map((item, i) => ({ ...item, text: verses[i]?.text })) }
  }, [tab.id])
  // Shown beside each tab on wide screens.
  const counts = useLiveQuery(async () => {
    const [bookmarks, highlights, notes] = await Promise.all([listBookmarks(), listHighlights(), listNotes()])
    return { bookmarks: bookmarks.length, highlights: highlights.length, notes: notes.length }
  })

  return (
    // Phones and tablets: tabs above a list. Wide screens: the tabs down the side and the verses as
    // cards in two columns.
    <Page>
      <PageTitle>Saved</PageTitle>

      <div className="lg:mt-8 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start lg:gap-8">
        <div
          className="mt-5 flex rounded-md bg-surface p-1 lg:sticky lg:top-6 lg:mt-0 lg:flex-col lg:gap-1 lg:bg-transparent lg:p-0"
          role="group"
          aria-label="Show"
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={tab.id === t.id}
              onClick={() => setParams(t.id === 'bookmarks' ? {} : { tab: t.id }, { replace: true })}
              className="h-10 flex-1 rounded-[0.6rem] text-sm font-medium text-ink-muted aria-pressed:bg-canvas aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-sm lg:flex lg:h-11 lg:flex-none lg:items-center lg:gap-3 lg:rounded-md lg:px-3 lg:text-[0.95rem] lg:hover:bg-surface lg:aria-pressed:bg-accent-tint lg:aria-pressed:text-accent lg:aria-pressed:shadow-none"
            >
              <t.icon className="hidden size-4.5 flex-none lg:block" strokeWidth={1.75} aria-hidden="true" />
              {t.label}
              {counts && <span className="ms-auto hidden text-xs font-medium text-ink-muted tabular-nums lg:inline">{counts[t.id]}</span>}
            </button>
          ))}
        </div>

        {data?.tab === tab.id &&
          (data.items.length === 0 ? (
            <Empty icon={tab.icon} title={`No ${tab.label.toLowerCase()} yet`}>
              {tab.empty}
            </Empty>
          ) : (
            <ul className="mt-2 flex flex-col gap-2 lg:mt-0 lg:gap-6" aria-label={tab.label}>
              {groupByBook(data.items).map((group) => {
                const name = bookName(group.bookId, data.translation?.bookNames)
                return (
                  <li key={group.bookId}>
                    <details open className="group/book">
                      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 border-b border-line py-2 select-none hover:text-accent lg:border-0 [&::-webkit-details-marker]:hidden">
                        <span lang={data.translation?.language} className="text-lg font-semibold">
                          {name}
                        </span>
                        <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-ink-muted tabular-nums">
                          {group.items.length}
                        </span>
                        <ChevronDown
                          className="ms-auto size-5 flex-none text-ink-muted transition-transform group-open/book:rotate-180"
                          strokeWidth={2.25}
                          aria-hidden="true"
                        />
                      </summary>
                      <ul className="lg:mt-2 lg:grid lg:grid-cols-2 lg:gap-4" aria-label={name}>
                        {group.items.map((item) => (
                          <li key={item.id} className="border-b border-line lg:border-0">
                            <SavedVerse item={item} translation={data.translation} kind={tab.id} />
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                )
              })}
            </ul>
          ))}
      </div>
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
        <span lang={translation?.language} className={`mt-1.5 line-clamp-3 leading-relaxed lg:line-clamp-5 text-ink-muted ${fontClass}`}>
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
  if (!translationId) return <div className="flex flex-col py-4 lg:h-full lg:rounded-[1.375rem] lg:border lg:border-line lg:p-5">{content}</div>
  return (
    <Link to={`${readerPath(translationId, item)}#v${item.verse}`} className="flex flex-col py-4 hover:bg-surface/60 lg:h-full lg:rounded-[1.375rem] lg:border lg:border-line lg:p-5">
      {content}
    </Link>
  )
}

function Empty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: string }) {
  return (
    <div className="mt-14 flex flex-col items-center text-center lg:mt-0 lg:rounded-[1.375rem] lg:border lg:border-dashed lg:border-line lg:py-16">
      <span className="flex size-14 items-center justify-center rounded-full bg-surface text-ink-muted">
        <Icon className="size-6" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <p className="mt-4 text-lg font-semibold">{title}</p>
      <p className="mt-1 max-w-xs text-ink-muted">{children}</p>
    </div>
  )
}
