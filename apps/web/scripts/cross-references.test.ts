import { describe, expect, it } from 'vitest'
import { decodeReferences, decodeVerse, encodeReferences, encodeVerse } from '../src/features/cross-references/codes.ts'
import { parseCrossReferences, parseOsisReference } from './cross-references.ts'

describe('verse codes', () => {
  it('turns verses into numbers and back', () => {
    expect(encodeVerse({ bookId: 'GEN', chapter: 1, verse: 1 })).toBe(1001001)
    expect(encodeVerse({ bookId: 'REV', chapter: 22, verse: 21 })).toBe(66022021)
    expect(decodeVerse(19119105)).toEqual({ bookId: 'PSA', chapter: 119, verse: 105 })
  })

  it('keeps passages as a first verse and a negated last verse', () => {
    const references = [
      { start: { bookId: 'ROM', chapter: 5, verse: 8 } },
      { start: { bookId: '1JN', chapter: 4, verse: 9 }, end: { bookId: '1JN', chapter: 4, verse: 10 } },
      { start: { bookId: 'LEV', chapter: 27, verse: 34 }, end: { bookId: 'NUM', chapter: 1, verse: 1 } },
    ] as const
    const codes = encodeReferences([...references])
    expect(codes).toEqual([45005008, 62004009, -62004010, 3027034, -4001001])
    expect(decodeReferences(codes)).toEqual(references)
    expect(() => decodeReferences([-45005008])).toThrow()
  })
})

describe('OpenBible.info cross references', () => {
  it('reads verses, passages and passages into the next book', () => {
    expect(parseOsisReference('Heb.1.10')).toEqual({ start: { bookId: 'HEB', chapter: 1, verse: 10 } })
    expect(parseOsisReference('Prov.8.22-Prov.8.30')).toEqual({
      start: { bookId: 'PRO', chapter: 8, verse: 22 },
      end: { bookId: 'PRO', chapter: 8, verse: 30 },
    })
    expect(parseOsisReference('Lev.27.34-Num.1.1').end).toEqual({ bookId: 'NUM', chapter: 1, verse: 1 })
    expect(() => parseOsisReference('Tob.1.1')).toThrow(/Unknown verse/)
  })

  it('leaves out references readers voted down, and refuses other files', () => {
    const text = 'From Verse\tTo Verse\tVotes\t#www.openbible.info CC-BY 2026-12-21\nGen.1.1\tHeb.1.10\t195\nGen.1.1\tPs.33.6\t0\nGen.1.1\tJohn.1.1\t-3\n'
    expect(parseCrossReferences(text, 1)).toEqual([
      { from: { bookId: 'GEN', chapter: 1, verse: 1 }, to: { start: { bookId: 'HEB', chapter: 1, verse: 10 } }, votes: 195 },
    ])
    expect(parseCrossReferences(text, -10)).toHaveLength(3)
    expect(() => parseCrossReferences('verse,verse\n', 1)).toThrow(/Not an OpenBible/)
  })
})
