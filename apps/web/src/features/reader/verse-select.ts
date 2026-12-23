import type { MouseEvent } from 'react'
import type { HighlightColor } from '../../db/database'
import { highlightStyles } from './highlight-colors'

/** What the user has added to a verse. */
export type VerseMarks = { highlight?: HighlightColor; bookmarked?: boolean; note?: boolean }

export type VerseSelection = {
  marks?: ReadonlyMap<number, VerseMarks>
  selected?: number | null
  /** Tap (or Enter on a verse number) selects a verse; on the selected verse, clears it. */
  onSelectVerse?: (verse: number | null) => void
}

/** Click handler for a container of verses: a tap on anything marked `data-verse` selects that verse. */
export function verseTapHandler(selected: number | null, onSelectVerse?: (verse: number | null) => void) {
  return (event: MouseEvent<HTMLElement>) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-verse]')
    if (!target || !onSelectVerse) return
    // Selecting words to copy them is not a tap on the verse.
    const selection = window.getSelection()
    if (selection && !selection.isCollapsed && !target.matches('button')) return
    const verse = Number(target.dataset.verse)
    onSelectVerse(verse === selected ? null : verse)
  }
}

/** Classes for a verse's text: its highlight, and a dotted underline when selected. */
export function verseTextClasses(marks: VerseMarks | undefined, selected: boolean): string {
  return [
    'cursor-pointer rounded-[0.25em] py-[0.15em] box-decoration-clone',
    marks?.highlight ? highlightStyles[marks.highlight].text : '',
    selected ? 'underline decoration-ink-muted decoration-dotted decoration-[0.08em] underline-offset-[0.3em]' : '',
  ].join(' ')
}
