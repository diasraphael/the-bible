import { BookOpen, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import type { TranslationRecord, VerseRef } from '../../db/database'
import { DictionaryArticle } from './dictionary-article'
import type { HardWordsMarker } from './hard-words-context'
import { lookUpHardWord, plainWord, type HardWord } from './hard-words'
import { OriginalWords } from './original-words'

/**
 * The verse panel's Words tab: the tapped word first (its simple meaning, then its original
 * word from Strong's), the simple meanings of the verse's other hard words, then all its words
 * in the original. Everything the word popup shows is here too, for keyboards and screen readers.
 */
export function VerseWords({
  translation,
  verseRef,
  text,
  word,
  marker,
}: {
  translation: TranslationRecord
  verseRef: VerseRef
  /** The verse's plain text, to find its hard words. */
  text: string
  word?: string
  /** The hard-words list; null outside English Bibles. */
  marker: HardWordsMarker | null
}) {
  const tapped = marker ? lookUpHardWord(marker.index, word, marker.oldEnglish) : undefined
  const others = marker ? hardWordsIn(text, marker).filter((hard) => hard.word !== tapped?.word) : []
  return (
    <div className="flex flex-col gap-5">
      {tapped && word && <MeaningCard word={word} hard={tapped} />}
      {others.length > 0 && (
        <section aria-labelledby="simple-meanings-title">
          <h3 id="simple-meanings-title" className="text-[0.8125rem] font-semibold text-ink-muted">
            {tapped ? 'Other words in this verse' : 'Simple meanings'}
          </h3>
          <ul className="mt-1">
            {others.map((hard) => (
              <li key={hard.word} className="border-b border-line py-2 last:border-b-0">
                <span lang="en" className="font-semibold">
                  {hard.shown}
                </span>
                <span className="text-ink-muted">: </span>
                {hard.meaning}
              </li>
            ))}
          </ul>
        </section>
      )}
      <OriginalWords translation={translation} verseRef={verseRef} word={word} />
    </div>
  )
}

/** The verse's hard words, each once, in order, as they are written in it. */
function hardWordsIn(text: string, marker: HardWordsMarker): (HardWord & { shown: string })[] {
  const found = new Map<string, HardWord & { shown: string }>()
  for (const [word] of text.matchAll(/[A-Za-z]+(?:['’][A-Za-z]+)?/g)) {
    const hard = lookUpHardWord(marker.index, word, marker.oldEnglish)
    if (hard && !found.has(hard.word)) found.set(hard.word, { ...hard, shown: plainWord(word) })
  }
  return [...found.values()]
}

/** The tapped word's simple meaning, with more from Easton's Bible Dictionary. */
function MeaningCard({ word, hard }: { word: string; hard: HardWord }) {
  const [more, setMore] = useState<string | null>(null)
  const open = more === hard.word
  return (
    <div role="region" aria-label={`Simple meaning of ${word}`} className="rounded-md bg-surface px-4 py-3.5">
      <p className="text-sm text-ink-muted">
        <span lang="en" className="font-semibold text-ink">
          {word}
        </span>{' '}
        means
      </p>
      <p className="mt-1 text-lg leading-snug">{hard.meaning}</p>
      {hard.dictionary && (
        <>
          <button
            type="button"
            onClick={() => setMore(open ? null : hard.word)}
            aria-expanded={open}
            className="-ms-1 mt-1 flex min-h-11 items-center gap-1.5 rounded-md px-1 text-sm font-semibold text-accent"
          >
            <BookOpen className="size-4.5" strokeWidth={1.75} aria-hidden="true" />
            More from Easton’s Bible Dictionary
            <ChevronDown className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`} strokeWidth={2} aria-hidden="true" />
          </button>
          {open && <DictionaryArticle headword={hard.dictionary} />}
        </>
      )}
    </div>
  )
}
