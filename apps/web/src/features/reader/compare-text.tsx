import { VerseNumber } from './chapter-text'
import type { CompareRow } from './compare'
import { verseTapHandler, verseTextClasses, type VerseSelection } from './verse-select'

type Props = VerseSelection & {
  rows: CompareRow[]
  mainLabel: string
  otherLabel: string
}

/**
 * Compare mode, as in the design: each verse in the translation being read, with the other
 * translation under it. On wide screens (80rem) the two stand side by side, like a parallel
 * Bible, with their names above the columns. Tapping either selects the verse; highlights show
 * on the first.
 */
export function CompareText({ rows, mainLabel, otherLabel, marks, selected = null, onSelectVerse }: Props) {
  return (
    <>
      {/* Wide screens: the translations' names head the two columns (each row names them otherwise). */}
      <div className="mb-[0.4em] hidden grid-cols-2 gap-x-[2em] border-b border-line pb-[0.3em] xl:grid">
        <Label className="text-accent">{mainLabel}</Label>
        <Label className="text-ink-muted">{otherLabel}</Label>
      </div>
      {/* Keyboard users select a verse with its number, which is a button; this adds tapping the text. */}
      <div className="leading-[calc(var(--reading-leading)-0.15)]" onClick={verseTapHandler(selected, onSelectVerse)}>
        {rows.map(({ verse, main, other }) => (
          <div
            key={verse}
            data-verse={verse}
            className="grid cursor-pointer grid-cols-[2.6em_minmax(0,1fr)] gap-x-[0.5em] gap-y-[0.4em] border-t border-line py-[0.65em] first:border-t-0 xl:grid-cols-2 xl:gap-x-[2em]"
          >
            <Label className="text-accent xl:hidden">{mainLabel}</Label>
            <p>
              <VerseNumber verse={verse} marks={marks?.get(verse)} selected={verse === selected} />
              {main ? <span className={verseTextClasses(marks?.get(verse), verse === selected)}>{main}</span> : <Missing label={mainLabel} />}
            </p>
            <Label className="text-ink-muted xl:hidden">{otherLabel}</Label>
            <p>{other ?? <Missing label={otherLabel} />}</p>
          </div>
        ))}
      </div>
    </>
  )
}

function Label({ className, children }: { className: string; children: string }) {
  return <span className={`pt-[0.45em] text-[0.65em] font-bold tracking-wide ${className}`}>{children}</span>
}

function Missing({ label }: { label: string }) {
  return <span className="text-[0.85em] text-ink-muted italic">Not in {label} at this verse number</span>
}
