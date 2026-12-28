import { VerseNumber } from './chapter-text'
import type { CompareRow } from './compare'
import { verseTapHandler, verseTextClasses, type VerseSelection } from './verse-select'

type Props = VerseSelection & {
  rows: CompareRow[]
  mainLabel: string
  otherLabel: string
  /** The two translations side by side, when the text has room for two columns. */
  sideBySide: boolean
}

/**
 * Compare mode, as in the design: each verse in the translation being read, with the other
 * translation under it. With room for two columns (`xl`, and the verse panel closed) the
 * two stand side by side, like a parallel Bible, with their names above the columns. Tapping either selects the verse; highlights show
 * on the first.
 */
export function CompareText({ rows, mainLabel, otherLabel, sideBySide, marks, selected = [], picking = false, onSelectVerse }: Props) {
  return (
    <>
      {/* Side by side, the translations' names head the two columns (each row names them otherwise). */}
      {sideBySide && (
        <div className="mb-[0.4em] grid grid-cols-2 gap-x-[2em] border-b border-line pb-[0.3em]">
          <Label className="text-accent">{mainLabel}</Label>
          <Label className="text-ink-muted">{otherLabel}</Label>
        </div>
      )}
      {/* Keyboard users select a verse with its number, which is a button; this adds tapping the text. */}
      <div className="leading-[calc(var(--reading-leading)-0.15)]" onClick={verseTapHandler(onSelectVerse)}>
        {rows.map(({ verse, main, other }) => (
          <div
            key={verse}
            data-verse={verse}
            className={`grid cursor-pointer gap-y-[0.4em] border-t border-line py-[0.65em] first:border-t-0 ${sideBySide ? 'grid-cols-2 gap-x-[2em]' : 'grid-cols-[2.6em_minmax(0,1fr)] gap-x-[0.5em]'}`}
          >
            {!sideBySide && <Label className="text-accent">{mainLabel}</Label>}
            <p>
              <VerseNumber verse={verse} marks={marks?.get(verse)} selected={selected.includes(verse)} picking={picking} />
              {main ? <span className={verseTextClasses(marks?.get(verse), selected.includes(verse), picking)}>{main}</span> : <Missing label={mainLabel} />}
            </p>
            {!sideBySide && <Label className="text-ink-muted">{otherLabel}</Label>}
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
