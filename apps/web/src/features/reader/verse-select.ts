import type { MouseEvent } from 'react'
import type { HighlightColor } from '../../db/database'
import { highlightStyles } from './highlight-colors'

/** What the user has added to a verse. */
export type VerseMarks = { highlight?: HighlightColor; bookmarked?: boolean; note?: boolean }

export type VerseSelection = {
  marks?: ReadonlyMap<number, VerseMarks>
  selected?: number | null
  /**
   * Tap (or Enter on a verse number) on a verse, with the word tapped (none on the number). The
   * reader selects the verse, moves to another word of it, or clears it.
   */
  onSelectVerse?: (verse: number, word?: string) => void
}

/** Click handler for a container of verses: a tap on anything marked `data-verse` selects that verse. */
export function verseTapHandler(onSelectVerse?: (verse: number, word?: string) => void) {
  return (event: MouseEvent<HTMLElement>) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-verse]')
    if (!target || !onSelectVerse) return
    // The second click of a double-click selects a word (to look it up); it is not another tap.
    if (event.detail > 1) return
    // Selecting words to copy them is not a tap on the verse.
    const selection = window.getSelection()
    if (selection && !selection.isCollapsed && !target.matches('button')) return
    onSelectVerse(Number(target.dataset.verse), target.matches('button') ? undefined : wordAtPoint(event.clientX, event.clientY))
  }
}

/** Letters, vowel signs and digits, with apostrophes inside a word ("LORD's"). */
const wordCharacter = /[\p{L}\p{M}\p{N}'’]/u

/** The word in `text` around `offset` (a caret position), without outer apostrophes. */
export function wordAround(text: string, offset: number): string | undefined {
  let start = Math.min(offset, text.length)
  let end = start
  while (start > 0 && wordCharacter.test(text[start - 1]!)) start--
  while (end < text.length && wordCharacter.test(text[end]!)) end++
  return text.slice(start, end).replace(/^['’]+|['’]+$/g, '') || undefined
}

type CaretDocument = Document & {
  caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null
  caretRangeFromPoint?: (x: number, y: number) => Range | null
}

/** The word under a tap or click, if it landed on text. */
function wordAtPoint(x: number, y: number): string | undefined {
  const doc = document as CaretDocument
  const position = doc.caretPositionFromPoint?.(x, y)
  const range = position ? null : doc.caretRangeFromPoint?.(x, y)
  const node = position?.offsetNode ?? range?.startContainer
  const offset = position?.offset ?? range?.startOffset ?? 0
  return node?.nodeType === Node.TEXT_NODE ? wordAround(node.textContent ?? '', offset) : undefined
}

/** Classes for a verse's text: its highlight, and a dotted underline when selected. */
export function verseTextClasses(marks: VerseMarks | undefined, selected: boolean): string {
  return [
    'cursor-pointer rounded-[0.25em] py-[0.15em] box-decoration-clone',
    marks?.highlight ? highlightStyles[marks.highlight].text : '',
    selected ? 'underline decoration-ink-muted decoration-dotted decoration-[0.08em] underline-offset-[0.3em]' : '',
  ].join(' ')
}
