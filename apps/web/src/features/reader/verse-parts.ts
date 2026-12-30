import type { Block, BlockKind, Inline, TextRun } from '../bible/types.ts'

/** Blocks whose text belongs to verses. Headings, superscriptions and breaks do not (as in `versesOf`). */
export const verseBlockKinds: ReadonlySet<BlockKind> = new Set(['p', 'q1', 'q2', 'q3', 'li'])

/**
 * A verse number (`through`: the last verse of a combined verse, shown "3–5"), a number inside a
 * combined verse (`joined`: no number shown, only a place to link to), or a run of one verse's
 * text inside a block.
 */
export type VersePart =
  | { kind: 'number'; verse: number; through?: number }
  | { kind: 'joined'; verse: number }
  | { kind: 'text'; verse: number | null; items: (string | TextRun)[] }

/**
 * Split each block into verse numbers and runs of text, each run tagged with its verse.
 * A verse runs on across blocks (poetry lines, paragraphs) until the next number, so text at
 * the start of a block belongs to the verse the previous block ended in.
 * Returns null for blocks that are not verse text.
 */
export function versePartsOf(blocks: Block[]): (VersePart[] | null)[] {
  let current: number | null = null
  let joinedUntil = 0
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
        // The numbers a combined verse covers were placed with its first number.
        if (inline.v <= joinedUntil) continue
        endRun()
        current = inline.v
        if (inline.to) {
          joinedUntil = inline.to
          parts.push({ kind: 'number', verse: inline.v, through: inline.to })
          // A link to a covered verse ("#v4") lands on the combined verse's start.
          for (let n = inline.v + 1; n <= inline.to; n++) parts.push({ kind: 'joined', verse: n })
        } else {
          parts.push({ kind: 'number', verse: inline.v })
        }
      } else {
        run.push(inline)
      }
    }
    endRun()
    return parts
  })
}

/**
 * Re-flow a chapter as one paragraph per verse, for the verse-by-verse layout.
 * Poetry lines and paragraph breaks inside a verse are joined with a space; headings,
 * superscriptions and speaker labels stay as they are; stanza breaks are dropped.
 */
export function verseBlocksOf(blocks: Block[]): Block[] {
  const out: Block[] = []
  let current: Block | null = null
  // Set at the end of a block, so text continuing the verse in the next block gets a space.
  let joinNext = false
  // The numbers a combined verse covers stay in its paragraph.
  let joinedUntil = 0
  for (const block of blocks) {
    if (!verseBlockKinds.has(block.k)) {
      if (block.k !== 'b') {
        out.push(block)
        current = null
      }
      continue
    }
    for (const inline of block.c) {
      if (typeof inline !== 'string' && 'v' in inline) {
        if (current && inline.v <= joinedUntil) {
          current.c.push(inline)
          continue
        }
        if (inline.to) joinedUntil = inline.to
        current = { k: 'p', c: [inline] }
        out.push(current)
        joinNext = false
        continue
      }
      if (!current) {
        current = { k: 'p', c: [] }
        out.push(current)
      } else if (joinNext && needsSpace(current.c.at(-1), inline)) {
        current.c.push(' ')
      }
      joinNext = false
      current.c.push(inline)
    }
    joinNext = true
  }
  return out
}

function needsSpace(before: Inline | undefined, after: string | TextRun): boolean {
  if (!before || (typeof before !== 'string' && 'v' in before)) return false
  const left = typeof before === 'string' ? before : before.t
  const right = typeof after === 'string' ? after : after.t
  return !/\s$/.test(left) && !/^\s/.test(right)
}
