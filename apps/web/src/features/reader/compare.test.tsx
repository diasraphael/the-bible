import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { TranslationRecord, VerseRecord } from '../../db/database'
import { comparePartner, compareRows } from './compare'
import { CompareText } from './compare-text'

const translation = (id: string): TranslationRecord => ({
  id,
  name: id,
  abbreviation: id.toUpperCase(),
  status: 'downloaded',
  downloadedAt: 0,
  bytes: 0,
  version: 'v1',
})
const kjv = translation('kjv')
const web = translation('web')
const bsb = translation('bsb')

const verse = (translationId: string, n: number, text: string): VerseRecord => ({
  translationId,
  bookId: 'ROM',
  chapter: 16,
  verse: n,
  text,
})

describe('comparePartner', () => {
  it('is off without a choice or a second translation', () => {
    expect(comparePartner(null, kjv, [kjv, web])).toBeUndefined()
    expect(comparePartner('web', kjv, [kjv])).toBeUndefined()
  })

  it('uses the chosen translation, or another one when the choice is the one being read', () => {
    expect(comparePartner('bsb', kjv, [kjv, web, bsb])).toBe(bsb)
    expect(comparePartner('web', web, [kjv, web])).toBe(kjv)
    expect(comparePartner('gone', kjv, [kjv, web])).toBe(web)
  })
})

describe('compareRows', () => {
  it('pairs verses by number and keeps verses only one translation has', () => {
    const rows = compareRows(
      [verse('kjv', 24, 'Grace'), verse('kjv', 25, 'Now to him'), verse('kjv', 26, 'But now')],
      [verse('web', 24, 'The grace'), verse('web', 23, 'Gaius')],
    )
    expect(rows).toEqual([
      { verse: 23, other: 'Gaius' },
      { verse: 24, main: 'Grace', other: 'The grace' },
      { verse: 25, main: 'Now to him' },
      { verse: 26, main: 'But now' },
    ])
  })
})

describe('CompareText', () => {
  it('stacks both translations per verse, with the verse anchor and highlight on the first', () => {
    const html = renderToStaticMarkup(
      <CompareText
        rows={[{ verse: 1, main: 'The LORD is my shepherd', other: 'Yahweh is my shepherd' }, { verse: 2, main: 'He maketh me' }]}
        mainLabel="KJV"
        otherLabel="WEB"
        sideBySide={false}
        marks={new Map([[1, { highlight: 'yellow' }]])}
      />,
    )
    expect(html).toContain('<sup id="v1"')
    expect(html).toMatch(/class="[^"]*bg-hl-yellow[^"]*">The LORD is my shepherd</)
    expect(html).toContain('Yahweh is my shepherd')
    expect(html).toContain('Not in WEB at this verse number')
    expect(html.match(/>KJV</g)).toHaveLength(2)
  })

  it('names the translations once, above two columns, when side by side', () => {
    const html = renderToStaticMarkup(
      <CompareText rows={[{ verse: 1, main: 'In the beginning', other: 'In the beginning' }, { verse: 2, main: 'And the earth' }]} mainLabel="KJV" otherLabel="WEB" sideBySide />,
    )
    expect(html.match(/>KJV</g)).toHaveLength(1)
    expect(html).toContain('grid-cols-2')
  })
})
