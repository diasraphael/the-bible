import { languageProps } from '../bible/text-direction'
import { VerseNumber } from './chapter-text'
import type { CompareRow } from './compare'
import { verseTapHandler, verseTextClasses, type VerseSelection } from './verse-select'

type Props = VerseSelection & {
  rows: CompareRow[]
  /** The compared translations' short names, the one being read first. */
  labels: string[]
  /** Their languages, in the same order: each line is laid out in its own direction. */
  languages: (string | undefined)[]
}

/**
 * Compare mode: each verse in the translation being read, with the others (up to two) under it,
 * on every screen size. The translations are named once, by the menus above the chapter, whose
 * order is the order of each verse's lines (a note under the heading says so). Tapping a verse selects it; selection and
 * highlights show on every translation's line.
 */
export function CompareText({ rows, labels, languages, marks, selected = [], picking = false, onSelectVerse }: Props) {
  return (
    // Keyboard users select a verse with its number, which is a button; this adds tapping the text.
    <div className="leading-[calc(var(--reading-leading)-0.15)]" onClick={verseTapHandler(onSelectVerse)}>
      {rows.map(({ verse, texts }) => (
        <div key={verse} data-verse={verse} className="flex cursor-pointer flex-col gap-y-[0.45em] border-t border-line py-[0.65em] first:border-t-0">
          {texts.map((text, index) => (
            <p key={index} {...languageProps(languages[index])} className={index > 0 ? 'text-ink-muted' : undefined}>
              {index === 0 && <VerseNumber verse={verse} marks={marks?.get(verse)} selected={selected.includes(verse)} picking={picking} />}
              {text ? (
                // Selected or highlighted, the verse shows so in every translation.
                <span className={verseTextClasses(marks?.get(verse), selected.includes(verse), picking)}>{text}</span>
              ) : (
                <Missing label={labels[index] ?? ''} />
              )}
            </p>
          ))}
        </div>
      ))}
    </div>
  )
}

function Missing({ label }: { label: string }) {
  return <span lang="en" dir="ltr" className="text-[0.85em] text-ink-muted italic">Not in {label} at this verse number</span>
}
