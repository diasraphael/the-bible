import { describe, expect, it } from 'vitest'
import { findBook, parseReference } from './reference.ts'

const ok = (input: string) => {
  const result = parseReference(input)
  return result?.ok ? result.reference : result
}

describe('parseReference', () => {
  it('reads book names in the translation\'s language when given them', () => {
    const names = { JHN: 'யோவான்', '1JN': '1 யோவான்', '1CO': '1 கொரிந்தியர்', GEN: 'ஆதியாகமம்', JOL: 'யோவேல்' } as const
    const own = (input: string) => {
      const result = parseReference(input, names)
      return result?.ok ? result.reference : result
    }
    expect(own('யோவான் 3:16')).toEqual({ kind: 'verse', bookId: 'JHN', chapter: 3, verse: 16 })
    expect(own('1 யோவான் 4')).toEqual({ kind: 'chapter', bookId: '1JN', chapter: 4 })
    expect(own('1 கொரி 13:4')).toEqual({ kind: 'verse', bookId: '1CO', chapter: 13, verse: 4 })
    expect(own('ஆதி')).toEqual({ kind: 'book', bookId: 'GEN' })
    expect(own('யோவ 3')).toBeNull() // John or Joel
    expect(own('John 3:16')).toEqual({ kind: 'verse', bookId: 'JHN', chapter: 3, verse: 16 })
    expect(parseReference('யோவான் 3:16')).toBeNull()
    expect(parseReference('யோவான் 30', names)).toEqual({ ok: false, message: 'யோவான் has 21 chapters.' })
  })


  it('reads books, chapters and verses', () => {
    expect(ok('John 3:16')).toEqual({ kind: 'verse', bookId: 'JHN', chapter: 3, verse: 16 })
    expect(ok('John 3')).toEqual({ kind: 'chapter', bookId: 'JHN', chapter: 3 })
    expect(ok('Genesis')).toEqual({ kind: 'book', bookId: 'GEN' })
  })

  it('accepts short forms, spacing and punctuation people type', () => {
    expect(ok('jn 3')).toEqual({ kind: 'chapter', bookId: 'JHN', chapter: 3 })
    expect(ok('  jn3:16 ')).toEqual({ kind: 'verse', bookId: 'JHN', chapter: 3, verse: 16 })
    expect(ok('gen 1')).toEqual({ kind: 'chapter', bookId: 'GEN', chapter: 1 })
    expect(ok('Ps 23')).toEqual({ kind: 'chapter', bookId: 'PSA', chapter: 23 })
    expect(ok('Psalm 23:4')).toEqual({ kind: 'verse', bookId: 'PSA', chapter: 23, verse: 4 })
    expect(ok('1 Cor 13:4')).toEqual({ kind: 'verse', bookId: '1CO', chapter: 13, verse: 4 })
    expect(ok('1co 13')).toEqual({ kind: 'chapter', bookId: '1CO', chapter: 13 })
    expect(ok('I John 4.8')).toEqual({ kind: 'verse', bookId: '1JN', chapter: 4, verse: 8 })
    expect(ok('Song of Solomon 2')).toEqual({ kind: 'chapter', bookId: 'SNG', chapter: 2 })
    expect(ok('Matt. 5:9')).toEqual({ kind: 'verse', bookId: 'MAT', chapter: 5, verse: 9 })
    expect(ok('Rev 22')).toEqual({ kind: 'chapter', bookId: 'REV', chapter: 22 })
    expect(ok('John 3:16-18')).toEqual({ kind: 'verse', bookId: 'JHN', chapter: 3, verse: 16 })
  })

  it('leaves ordinary words to the text search', () => {
    expect(parseReference('love')).toBeNull()
    expect(parseReference('love God')).toBeNull()
    expect(parseReference('the light shineth')).toBeNull()
    expect(parseReference('')).toBeNull()
  })

  it('explains a chapter that does not exist', () => {
    expect(parseReference('John 99')).toEqual({ ok: false, message: 'John has 21 chapters.' })
    expect(parseReference('Jude 2')).toEqual({ ok: false, message: 'Jude has 1 chapter.' })
  })
})

describe('findBook', () => {
  it('accepts unambiguous prefixes only', () => {
    expect(findBook('exo')).toBe('EXO')
    expect(findBook('phile')).toBe('PHM')
    expect(findBook('jo')).toBeNull()
    expect(findBook('joh')).toBe('JHN')
    expect(findBook('ph')).toBeNull()
  })
})
