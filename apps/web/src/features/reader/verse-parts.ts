import type { Block, BlockKind, Inline, TextRun } from '../bible/types'

/** Blocks whose text belongs to verses. Headings, superscriptions and breaks do not (as in `versesOf`). */
export const verseBlockKinds: ReadonlySet<BlockKind> = new Set(['p', 'q1', 'q2', 'q3', 'li'])

/** A verse number, or a run of one verse's text inside a block. */
export type VersePart = { kind: 'number'; verse: number } | { kind: 'text'; verse: number | null; items: (string | TextRun)[] }

/**
 * Split each block into verse numbers and runs of text, each run tagged with its verse.
 * A verse runs on across blocks (poetry lines, paragraphs) until the next number, so text at
 * the start of a block belongs to the verse the previous block ended in.
 * Returns null for blocks that are not verse text.
 */
export function versePartsOf(blocks: Block[]): (VersePart[] | null)[] {
  let current: number | null = null
  return blocks.map((block) => {
    if (!verseBlockKinds.has(block.k)) return null
    const parts: VersePart[] = []
    let run: (string | TextRun)[] = []
    const endRun = () => {
      if (run.length) parts.push({ kind: 'text', verse: current, items: run })
      run = []
    }
    for (const inline of block.c as Inline[]) {
      if (typeof inline !== 'string' && 'v' in inline) {
        endRun()
        current = inline.v
        parts.push({ kind: 'number', verse: inline.v })
      } else {
        run.push(inline)
      }
    }
    endRun()
    return parts
  })
}
