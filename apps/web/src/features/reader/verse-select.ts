import type { MouseEvent } from 'react'
import type { HighlightColor } from '../../db/database'
import { highlightStyles } from './highlight-colors'

/** What the user has added to a verse. */
export type VerseMarks = { highlight?: HighlightColor; bookmarked?: boolean; note?: boolean }

export type VerseSelection = {
  marks?: ReadonlyMap<number, VerseMarks>
  /** The selected verses (none, one or several). */
  selected?: readonly number[]
  /** Choosing several verses: each shows a checkbox, ticked when selected. */
  picking?: boolean
  /**
   * Tap (or Enter on a verse number) on a verse, with the word tapped and where it is on screen
   * (none on the number). The reader selects the verse, moves to another word of it, clears it,
   * or shows the word's meaning.
   */
  onSelectVerse?: SelectVerse
}

export type SelectVerse = (verse: number, word?: string, at?: WordBox) => void

/** Where a tapped word is on screen, to show its meaning beside it. */
export type WordBox = { left: number; top: number; right: number; bottom: number }

/** Click handler for a container of verses: a tap on anything marked `data-verse` selects that verse. */
export function verseTapHandler(onSelectVerse?: SelectVerse) {
  return (event: MouseEvent<HTMLElement>) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-verse]')
    if (!target || !onSelectVerse) return
    // The second click of a double-click selects a word (to look it up); it is not another tap.
    if (event.detail > 1) return
    // Selecting words to copy them is not a tap on the verse.
    const selection = window.getSelection()
    if (selection && !selection.isCollapsed && !target.matches('button')) return
    const tapped = target.matches('button') ? undefined : wordAtPoint(event.clientX, event.clientY)
    onSelectVerse(Number(target.dataset.verse), tapped?.word, tapped?.box)
  }
}

/** Letters, vowel signs and digits, with apostrophes inside a word ("LORD's"). */
const wordCharacter = /[\p{L}\p{M}\p{N}'’]/u

/** The word in `text` around `offset` (a caret position), without outer apostrophes. */
export function wordAround(text: string, offset: number): string | undefined {
  return wordSpan(text, offset)?.word
}

/** The word around `offset` and where it starts and ends in `text`. */
function wordSpan(text: string, offset: number): { word: string; start: number; end: number } | undefined {
  let start = Math.min(offset, text.length)
  let end = start
  while (start > 0 && wordCharacter.test(text[start - 1]!)) start--
  while (end < text.length && wordCharacter.test(text[end]!)) end++
  while (start < end && /['’]/.test(text[start]!)) start++
  while (end > start && /['’]/.test(text[end - 1]!)) end--
  return end > start ? { word: text.slice(start, end), start, end } : undefined
}

type CaretDocument = Document & {
  caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null
  caretRangeFromPoint?: (x: number, y: number) => Range | null
}

/** The word under a tap or click, if it landed on text, and its box on screen. */
function wordAtPoint(x: number, y: number): { word: string; box: WordBox } | undefined {
  const doc = document as CaretDocument
  const position = doc.caretPositionFromPoint?.(x, y)
  const range = position ? null : doc.caretRangeFromPoint?.(x, y)
  const node = position?.offsetNode ?? range?.startContainer
  const offset = position?.offset ?? range?.startOffset ?? 0
  if (node?.nodeType !== Node.TEXT_NODE) return undefined
  const span = wordSpan(node.textContent ?? '', offset)
  if (!span) return undefined
  const word = document.createRange()
  word.setStart(node, span.start)
  word.setEnd(node, span.end)
  // A word broken over two lines has two boxes: use the one tapped.
  const rects = [...word.getClientRects()]
  const rect = rects.find((r) => y >= r.top && y <= r.bottom) ?? word.getBoundingClientRect()
  return { word: span.word, box: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom } }
}

/** Classes for a verse's text: its highlight, and a dotted underline when selected. */
export function verseTextClasses(marks: VerseMarks | undefined, selected: boolean, picking = false): string {
  return [
    'cursor-pointer rounded-[0.25em] py-[0.15em] box-decoration-clone',
    marks?.highlight ? highlightStyles[marks.highlight].text : picking && selected ? 'bg-accent-tint' : '',
    // One verse selected the usual way: a dotted line under it. Ticked verses have their checkbox.
    selected && !picking ? 'underline decoration-ink-muted decoration-dotted decoration-[0.08em] underline-offset-[0.3em]' : '',
  ].join(' ')
}
