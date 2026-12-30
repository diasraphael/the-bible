import { describe, expect, it } from 'vitest'
import type { Block } from '../bible/types'
import { verseBlocksOf, versePartsOf } from './verse-parts'

describe('versePartsOf', () => {
  it('tags each run of text with its verse, carrying a verse over poetry lines', () => {
    const blocks: Block[] = [
      { k: 'd', c: ['A Psalm of David.'] },
      { k: 'q1', c: [{ v: 1 }, 'The LORD is my shepherd;'] },
      { k: 'q2', c: ['I shall not want.'] },
      { k: 'b', c: [] },
      { k: 'p', c: [{ v: 2 }, 'He maketh me ', { t: 'to', i: 1 }, ' lie down. ', { v: 3 }, 'He restoreth my soul.'] },
    ]
    expect(versePartsOf(blocks)).toEqual([
      null,
      [
        { kind: 'number', verse: 1 },
        { kind: 'text', verse: 1, items: ['The LORD is my shepherd;'] },
      ],
      [{ kind: 'text', verse: 1, items: ['I shall not want.'] }],
      null,
      [
        { kind: 'number', verse: 2 },
        { kind: 'text', verse: 2, items: ['He maketh me ', { t: 'to', i: 1 }, ' lie down. '] },
        { kind: 'number', verse: 3 },
        { kind: 'text', verse: 3, items: ['He restoreth my soul.'] },
      ],
    ])
  })

  it('leaves text before the first verse number untagged', () => {
    expect(versePartsOf([{ k: 'p', c: ['Intro'] }])).toEqual([[{ kind: 'text', verse: null, items: ['Intro'] }]])
  })
})

describe('verseBlocksOf', () => {
  it('puts each verse in its own paragraph, joining poetry lines and paragraphs', () => {
    const blocks: Block[] = [
      { k: 's', c: ['The Shepherd'] },
      { k: 'q1', c: [{ v: 1 }, 'The LORD is my shepherd;'] },
      { k: 'q2', c: ['I shall not want.'] },
      { k: 'b', c: [] },
      { k: 'p', c: [{ v: 2 }, 'He maketh me ', { t: 'to', i: 1 }, ' lie down. ', { v: 3 }, 'He restoreth'] },
      { k: 'p', c: [' my soul.'] },
    ]
    expect(verseBlocksOf(blocks)).toEqual([
      { k: 's', c: ['The Shepherd'] },
      { k: 'p', c: [{ v: 1 }, 'The LORD is my shepherd;', ' ', 'I shall not want.'] },
      { k: 'p', c: [{ v: 2 }, 'He maketh me ', { t: 'to', i: 1 }, ' lie down. '] },
      { k: 'p', c: [{ v: 3 }, 'He restoreth', ' my soul.'] },
    ])
  })
})

describe('combined verses ("3–5")', () => {
  const blocks: Block[] = [
    { k: 'p', c: [{ v: 1 }, 'One.', { v: 2, to: 4 }, 'Two to four.'] },
    { k: 'p', c: [{ v: 3 }, { v: 4 }, { v: 5 }, 'Five.'] },
  ]

  it('shows the range on its first number, with link targets for the others right after it', () => {
    expect(versePartsOf(blocks)).toEqual([
      [
        { kind: 'number', verse: 1 },
        { kind: 'text', verse: 1, items: ['One.'] },
        { kind: 'number', verse: 2, through: 4 },
        { kind: 'joined', verse: 3 },
        { kind: 'joined', verse: 4 },
        { kind: 'text', verse: 2, items: ['Two to four.'] },
      ],
      [
        { kind: 'number', verse: 5 },
        { kind: 'text', verse: 5, items: ['Five.'] },
      ],
    ])
  })

  it('keeps the covered numbers in the combined verse\'s paragraph, verse by verse', () => {
    expect(verseBlocksOf(blocks)).toEqual([
      { k: 'p', c: [{ v: 1 }, 'One.'] },
      { k: 'p', c: [{ v: 2, to: 4 }, 'Two to four.', { v: 3 }, { v: 4 }] },
      { k: 'p', c: [{ v: 5 }, 'Five.'] },
    ])
  })
})
