import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import type { TranslationRecord, VerseRef } from '../../db/database'
import { getOriginalWords, getWordStudyInfo, type OriginalWord } from '../../db/word-study-store'
import { matchTappedWord } from './match-word'
import { WordStudyDownload } from './word-study-download'

/** Words listed before "Show all". */
const first = 8

/**
 * The Hebrew or Greek words behind the selected verse, with their meanings from Strong's
 * dictionary. A word tapped in an English Bible comes first, as a card (on phones too); the rest
 * are listed on desktop, and behind a row on phones so the sheet stays small. Works with every
 * translation: verses line up by number, and the English words shown are the KJV's.
 */
export function OriginalWords({ translation, verseRef, word }: { translation: TranslationRecord; verseRef: VerseRef; word?: string }) {
  const key = `${verseRef.bookId} ${verseRef.chapter}:${verseRef.verse}`
  const [shownFor, setShownFor] = useState({ key, all: false, open: false })
  const view = shownFor.key === key ? shownFor : { key, all: false, open: false }
  const info = useLiveQuery(async () => (await getWordStudyInfo()) ?? null)
  const data = useLiveQuery(async () => ({ key, words: info ? await getOriginalWords(verseRef) : [] }), [info?.textHash, key])
  if (info === undefined) return null

  const words = data?.key === key ? data.words : null
  const english = !translation.language || translation.language === 'en'
  const tapped = words && english ? matchTappedWord(words, word) : -1
  const focused = tapped >= 0 ? words![tapped] : undefined
  const listed = words ? (view.all ? words : words.slice(0, first)) : []

  return (
    <section aria-labelledby="original-words-title" className="mt-2 border-t border-line pt-4">
      <h3 id="original-words-title" className="hidden text-[0.8125rem] font-semibold text-ink-muted lg:block">
        Words in the original
      </h3>
      {focused && <WordCard word={focused} />}
      {!english && (
        <p className="mt-1 mb-1 text-sm text-ink-muted lg:mt-2">
          To look up a word in {languageName(translation.language)}, press and hold it (or double-click it), then choose Look Up.
        </p>
      )}
      <button
        type="button"
        onClick={() => setShownFor({ ...view, open: !view.open })}
        aria-expanded={view.open}
        aria-controls="original-words-body"
        className="flex min-h-11 w-full items-center justify-between text-[0.8125rem] font-semibold text-ink-muted lg:hidden"
      >
        <span>
          {focused ? 'All words in the original' : 'Words in the original'}
          {words && words.length > 0 ? ` (${words.length})` : ''}
        </span>
        <ChevronDown className={`size-4.5 transition-transform ${view.open ? 'rotate-180' : ''}`} strokeWidth={2} aria-hidden="true" />
      </button>
      <div id="original-words-body" className={view.open ? 'block' : 'hidden lg:block'}>
        {info === null ? (
          <div className="mt-2">
            <WordStudyDownload compact />
          </div>
        ) : !words ? null : words.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">No original words for this verse.</p>
        ) : (
          <>
            <ul className="mt-1">
              {listed.map((item) => (
                <li
                  key={item.key}
                  aria-current={item === focused ? 'true' : undefined}
                  className="border-b border-line py-2.5 last:border-b-0 aria-[current]:bg-surface"
                >
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <span lang="en" className="font-semibold">
                      {item.english}
                    </span>
                    <Lemma word={item} className="text-lg" />
                    <span className="text-sm text-ink-muted italic">{item.transliteration}</span>
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed">{item.meaning}</p>
                </li>
              ))}
            </ul>
            {!view.all && words.length > first && (
              <button
                type="button"
                onClick={() => setShownFor({ ...view, all: true })}
                className="mt-2 h-11 w-full rounded-full bg-surface text-sm font-semibold hover:bg-accent-tint"
              >
                Show all {words.length}
              </button>
            )}
            <p className="mt-4 text-xs leading-relaxed text-ink-muted">
              {english ? '' : 'The English words are the KJV’s. '}
              {info.attribution}{' '}
              <a href={info.sourceUrl} target="_blank" rel="noreferrer" className="underline hover:text-accent">
                Source
              </a>{' '}
              <a href={info.licenseUrl} target="_blank" rel="noreferrer" className="underline hover:text-accent">
                License
              </a>
            </p>
          </>
        )}
      </div>
    </section>
  )
}

/** The tapped word: its original, how to say it, its meaning and how the KJV renders it. */
function WordCard({ word }: { word: OriginalWord }) {
  const greek = word.key.startsWith('G')
  return (
    <div role="region" aria-label={`Meaning of ${word.english}`} className="mt-2 mb-1 rounded-md bg-surface px-4 py-3.5">
      <p className="text-sm text-ink-muted">
        <span lang="en" className="font-semibold text-ink">
          {word.english}
        </span>{' '}
        in the original
      </p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2.5">
        <Lemma word={word} className="text-2xl" />
        <span className="text-ink-muted italic">{word.transliteration}</span>
      </p>
      <p className="mt-1.5 leading-relaxed">{word.meaning}</p>
      <p className="mt-2 text-xs text-ink-muted">
        {greek ? 'Greek' : 'Hebrew'} · Strong’s {word.key}
        {word.kjv ? ` · In the KJV: ${word.kjv}` : ''}
      </p>
    </div>
  )
}

function languageName(code = 'en'): string {
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? code
  } catch {
    return code
  }
}

/** The word in Hebrew (right to left) or Greek letters. */
function Lemma({ word, className }: { word: OriginalWord; className: string }) {
  const greek = word.key.startsWith('G')
  return (
    <span lang={greek ? 'grc' : 'he'} dir={greek ? 'ltr' : 'rtl'} className={className}>
      {word.lemma}
    </span>
  )
}
