import { describe, expect, it } from 'vitest'
import { matchesTranslation } from './find-translation.ts'

const kjv = {
  abbreviation: 'KJV',
  name: 'King James Version',
  language: 'en',
  description: 'The classic translation of 1611, in its 1769 spelling',
  license: 'Public Domain',
}
const tamil = {
  abbreviation: 'TAOVBSI',
  name: 'Tamil Old Version (Bible Society of India)',
  language: 'ta',
  description: 'பழைய திருப்புதல்',
  license: 'Public Domain',
}
const hindi = { abbreviation: 'HINIRV', name: 'Hindi Indian Revised Version', language: 'hi', license: 'CC BY-SA 4.0' }

describe('matchesTranslation', () => {
  it('finds by abbreviation, name, description or year, ignoring case', () => {
    expect(matchesTranslation(kjv, 'kjv')).toBe(true)
    expect(matchesTranslation(kjv, 'king james')).toBe(true)
    expect(matchesTranslation(kjv, '1611')).toBe(true)
    expect(matchesTranslation(kjv, 'webster')).toBe(false)
  })

  it('finds by language, in English or in the language itself', () => {
    expect(matchesTranslation(tamil, 'tamil')).toBe(true)
    expect(matchesTranslation(tamil, 'தமிழ்')).toBe(true)
    expect(matchesTranslation(hindi, 'हिन्दी')).toBe(true)
    expect(matchesTranslation(kjv, 'tamil')).toBe(false)
  })

  it('needs every word, each starting a word', () => {
    expect(matchesTranslation(hindi, 'hindi revised')).toBe(true)
    expect(matchesTranslation(hindi, 'hindi old')).toBe(false)
    expect(matchesTranslation(kjv, 'ames')).toBe(false)
    expect(matchesTranslation(hindi, 'cc by')).toBe(true)
  })

  it('keeps Tamil vowel signs, and matches everything when empty', () => {
    expect(matchesTranslation(tamil, 'பழைய')).toBe(true)
    expect(matchesTranslation(tamil, '  ')).toBe(true)
  })
})
