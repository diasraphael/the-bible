import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { getVerses } from '../../db/bible-store'
import { getCrossReferences, getCrossReferencesInfo } from '../../db/cross-references-store'
import type { TranslationRecord, VerseRef } from '../../db/database'
import { passageTitle, readerPath } from '../bible/navigation'
import { useReadingFontClass } from '../reader/reading-font'
import { CrossReferencesDownload } from './cross-references-download'

/** References shown before "Show all". */
const first = 8
/** Verses of a passage shown in the list; the rest is in the reader. */
const passageVerses = 3

/**
 * The selected verse's cross references, strongest first, each with its text in the translation
 * being read and opening it in the reader. Listed in the verse panel on desktop; on phones behind
 * a "Cross references" row, so the sheet stays small.
 */
export function CrossReferencesList({ translation, verseRef }: { translation: TranslationRecord; verseRef: VerseRef }) {
  const fontClass = useReadingFontClass()
  const key = `${verseRef.bookId} ${verseRef.chapter}:${verseRef.verse}`
  const [shownFor, setShownFor] = useState<{ key: string; all: boolean; open: boolean }>({ key, all: false, open: false })
  const view = shownFor.key === key ? shownFor : { key, all: false, open: false }
  const info = useLiveQuery(async () => (await getCrossReferencesInfo()) ?? null)
  const data = useLiveQuery(async () => {
    if (!info) return null
    const references = await getCrossReferences(verseRef)
    const listed = view.all ? references : references.slice(0, first)
    // The first few verses of each passage, in one read.
    const wanted = listed.map(({ start, end }) => {
      const sameChapter = end && end.bookId === start.bookId && end.chapter === start.chapter
      const last = sameChapter ? Math.min(end.verse, start.verse + passageVerses - 1) : start.verse
      const more = Boolean(end) && (!sameChapter || end!.verse > last)
      return { start, verses: Array.from({ length: last - start.verse + 1 }, (_, i) => ({ ...start, verse: start.verse + i })), more }
    })
    const texts = await getVerses(translation.id, wanted.flatMap((w) => w.verses))
    let next = 0
    const items = listed.map((reference, i) => {
      const { verses, more } = wanted[i]!
      const text = verses.map(() => texts[next++]?.text ?? '').filter(Boolean).join(' ')
      return { ...reference, text: more ? `${text} …` : text }
    })
    return { key, total: references.length, items }
  }, [info?.textHash, translation.id, key, view.all])

  return (
    <section aria-labelledby="cross-references-title" className="mt-2 border-t border-line pt-4">
      <h3 id="cross-references-title" className="hidden text-[0.8125rem] font-semibold text-ink-muted lg:block">
        Cross references
      </h3>
      <button
        type="button"
        onClick={() => setShownFor({ ...view, open: !view.open })}
        aria-expanded={view.open}
        aria-controls="cross-references-body"
        className="flex min-h-11 w-full items-center justify-between text-[0.8125rem] font-semibold text-ink-muted lg:hidden"
      >
        <span>Cross references{data?.key === key && data.total > 0 ? ` (${data.total})` : ''}</span>
        <ChevronDown className={`size-4.5 transition-transform ${view.open ? 'rotate-180' : ''}`} strokeWidth={2} aria-hidden="true" />
      </button>
      <div id="cross-references-body" className={view.open ? 'block' : 'hidden lg:block'}>
        {info === null ? (
          <div className="mt-2">
            <CrossReferencesDownload compact />
          </div>
        ) : data?.key !== key ? null : data.total === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">No cross references for this verse.</p>
        ) : (
          <>
            <ul className="mt-1">
              {data.items.map(({ start, end, text }) => (
                <li key={`${start.bookId}${start.chapter}:${start.verse}`} className="border-b border-line last:border-b-0">
                  <Link to={`${readerPath(translation.id, start)}#v${start.verse}`} className="block py-3 hover:bg-surface">
                    <span lang={translation.language} className="block text-sm font-semibold text-accent">
                      {passageTitle(start, end, translation.bookNames)}
                    </span>
                    {text && (
                      <span lang={translation.language} className={`mt-1 block leading-relaxed ${fontClass}`}>
                        {text}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
            {!view.all && data.total > first && (
              <button
                type="button"
                onClick={() => setShownFor({ ...view, all: true })}
                className="mt-2 h-11 w-full rounded-full bg-surface text-sm font-semibold hover:bg-accent-tint"
              >
                Show all {data.total}
              </button>
            )}
            {info && (
              <p className="mt-4 text-xs leading-relaxed text-ink-muted">
                {info.attribution}{' '}
                <a href={info.sourceUrl} target="_blank" rel="noreferrer" className="underline hover:text-accent">
                  Source
                </a>{' '}
                <a href={info.licenseUrl} target="_blank" rel="noreferrer" className="underline hover:text-accent">
                  License
                </a>
              </p>
            )}
          </>
        )}
      </div>
    </section>
  )
}
