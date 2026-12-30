import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, Bookmark, MessageSquare } from 'lucide-react'
import { Link } from 'react-router'
import { getVerses } from '../../db/bible-store'
import type { HighlightColor, VerseRef } from '../../db/database'
import { listBookmarks, listHighlights, listNotes } from '../../db/user-store'
import { readerPath, verseTitle } from '../bible/navigation'
import { getReadingTranslation } from '../bible/reading-translation'
import { highlightStyles } from '../reader/highlight-colors'
import { useReadingFontClass } from '../reader/reading-font'
import { languageProps } from '../bible/text-direction'

type Recent = VerseRef & { updatedAt: number; color?: HighlightColor; bookmarked?: boolean; note?: string }

const shown = 3

/**
 * On wide screens, under the first row of Today: the verses most recently highlighted, saved or
 * written about, one card per verse, with a way to the Saved tab.
 */
export function RecentlySaved() {
  const fontClass = useReadingFontClass()
  const data = useLiveQuery(async () => {
    const [bookmarks, highlights, notes, translation] = await Promise.all([
      listBookmarks(),
      listHighlights(),
      listNotes(),
      getReadingTranslation(),
    ])
    // One entry per verse, with everything added to it, newest first.
    const byVerse = new Map<string, Recent>()
    const add = (ref: VerseRef & { updatedAt: number }, extra: Partial<Recent>) => {
      const key = `${ref.bookId} ${ref.chapter}:${ref.verse}`
      const known = byVerse.get(key)
      byVerse.set(key, {
        ...known,
        bookId: ref.bookId,
        chapter: ref.chapter,
        verse: ref.verse,
        ...extra,
        updatedAt: Math.max(known?.updatedAt ?? 0, ref.updatedAt),
      })
    }
    for (const b of bookmarks) add(b, { bookmarked: true })
    for (const h of highlights) add(h, { color: h.color })
    for (const n of notes) add(n, { note: n.body })
    const recent = [...byVerse.values()].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, shown)
    const verses = translation ? await getVerses(translation.id, recent) : []
    return { translation, recent: recent.map((item, i) => ({ ...item, text: verses[i]?.text })) }
  })
  if (!data?.translation) return null
  const { translation, recent } = data

  return (
    <section aria-labelledby="recent-label" className="col-span-2 hidden lg:block">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 id="recent-label" className="text-xs font-semibold tracking-widest text-label uppercase">
          Recently saved
        </h2>
        {recent.length > 0 && (
          <Link to="/saved" className="flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
            All saved verses
            <ArrowRight className="size-4" strokeWidth={2.25} aria-hidden="true" />
          </Link>
        )}
      </div>
      {recent.length === 0 ? (
        <p className="rounded-[1.375rem] border border-dashed border-line px-5 py-6 text-ink-muted">
          Verses you highlight, save or write a note on while reading show up here.
        </p>
      ) : (
        <ul className="grid grid-cols-3 gap-4">
          {recent.map((item) => (
            <li key={`${item.bookId}${item.chapter}:${item.verse}`}>
              <Link
                to={`${readerPath(translation.id, item)}#v${item.verse}`}
                className="flex h-full flex-col rounded-[1.375rem] border border-line p-5 hover:bg-surface"
              >
                <span className="flex items-center justify-between gap-2">
                  <span {...languageProps(translation.language)} className="font-semibold">
                    {verseTitle(item, translation.bookNames)}
                  </span>
                  <span className="flex items-center gap-1.5 text-accent">
                    {item.color && (
                      <span className={`size-3.5 rounded-full border ${highlightStyles[item.color].swatch}`}>
                        <span className="sr-only">{highlightStyles[item.color].name} highlight</span>
                      </span>
                    )}
                    {item.bookmarked && (
                      <>
                        <Bookmark className="size-4" strokeWidth={2} aria-hidden="true" />
                        <span className="sr-only">saved</span>
                      </>
                    )}
                    {item.note && <MessageSquare className="size-4" strokeWidth={2} aria-hidden="true" />}
                  </span>
                </span>
                {item.text && (
                  <span {...languageProps(translation.language)} className={`mt-2 line-clamp-4 leading-relaxed text-ink-muted ${fontClass}`}>
                    {item.text}
                  </span>
                )}
                {item.note && (
                  <span className="mt-3 line-clamp-2 border-s-2 border-accent ps-3 text-sm whitespace-pre-line">
                    <span className="sr-only">Note: </span>
                    {item.note}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
