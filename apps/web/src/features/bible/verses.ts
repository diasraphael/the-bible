import type { BlockKind, Chapter } from './types.ts'

export type Verse = { n: number; text: string }

/** Blocks whose text belongs to the verse in progress. Headings and breaks do not. */
const verseKinds: ReadonlySet<BlockKind> = new Set(['p', 'q1', 'q2', 'q3', 'li'])

/** Flatten a chapter into plain-text verses, for search, copy, compare and validation. */
export function versesOf(chapter: Chapter): Verse[] {
  const verses: Verse[] = []
  let current: { n: number; text: string } | null = null

  const finish = () => {
    if (current) verses.push({ n: current.n, text: current.text.replace(/\s+/g, ' ').trim() })
  }

  for (const block of chapter.blocks) {
    if (!verseKinds.has(block.k)) continue
    for (const inline of block.c) {
      if (typeof inline === 'string') {
        if (current) current.text += inline
      } else if ('v' in inline) {
        finish()
        current = { n: inline.v, text: '' }
      } else if (current) {
        current.text += inline.t
      }
    }
    // Each block (paragraph or poetry line) ends with a space, so lines never run together.
    if (current) current.text += ' '
  }
  finish()
  return verses
}
