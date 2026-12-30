import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { TranslationRecord, VerseRecord } from '../../db/database'
import { chooseInSlot, compareOrderNote, comparePartners, compareRows } from './compare'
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

describe('comparePartners', () => {
  it('is off without a choice or a second translation', () => {
    expect(comparePartners('', kjv, [kjv, web])).toEqual([])
    expect(comparePartners('web', kjv, [kjv])).toEqual([])
  })

  it('uses the chosen translations (two at most), or another one when none of them is left', () => {
    expect(comparePartners('bsb', kjv, [kjv, web, bsb])).toEqual([bsb])
    expect(comparePartners('bsb,web', kjv, [kjv, web, bsb])).toEqual([bsb, web])
    expect(comparePartners('kjv,web', web, [kjv, web, bsb])).toEqual([kjv])
    expect(comparePartners('web,bsb,kjv', translation('asv'), [kjv, web, bsb])).toEqual([web, bsb])
    expect(comparePartners('gone', kjv, [kjv, web])).toEqual([web])
  })
})

describe('chooseInSlot', () => {
  it('puts a translation in a place, swapping when it was shown elsewhere', () => {
    expect(chooseInSlot(['kjv', 'web'], 1, 'bsb')).toEqual(['kjv', 'bsb'])
    expect(chooseInSlot(['kjv', 'web', 'bsb'], 0, 'bsb')).toEqual(['bsb', 'web', 'kjv'])
    expect(chooseInSlot(['kjv', 'web'], 0, 'kjv')).toEqual(['kjv', 'web'])
  })
})

describe('compareRows', () => {
  it('lines up verses by number and keeps verses only some translations have', () => {
    const rows = compareRows([
      [verse('kjv', 24, 'Grace'), verse('kjv', 25, 'Now to him'), verse('kjv', 26, 'But now')],
      [verse('web', 24, 'The grace'), verse('web', 23, 'Gaius')],
      [verse('bsb', 24, 'May the grace')],
    ])
    expect(rows).toEqual([
      { verse: 23, texts: [undefined, 'Gaius', undefined] },
      { verse: 24, texts: ['Grace', 'The grace', 'May the grace'] },
      { verse: 25, texts: ['Now to him', undefined, undefined] },
      { verse: 26, texts: ['But now', undefined, undefined] },
    ])
  })
})

describe('CompareText', () => {
  it('stacks the translations per verse without naming them, with the verse anchor on the first and the highlight on each', () => {
    const html = renderToStaticMarkup(
      <CompareText
        rows={[
          { verse: 1, texts: ['The LORD is my shepherd', 'Yahweh is my shepherd', 'The LORD is my shepherd; I lack nothing'] },
          { verse: 2, texts: ['He maketh me', undefined, 'He makes me'] },
        ]}
        labels={['KJV', 'WEB', 'BSB']}
        languages={['en', 'en', 'en']}
        marks={new Map([[1, { highlight: 'yellow' }]])}
      />,
    )
    expect(html).toContain('<sup id="v1"')
    expect(html).toMatch(/class="[^"]*bg-hl-yellow[^"]*">The LORD is my shepherd</)
    expect(html).toMatch(/class="[^"]*bg-hl-yellow[^"]*">Yahweh is my shepherd</)
    expect(html).not.toMatch(/bg-hl-yellow[^"]*">He makes me</)
    expect(html).toContain('Yahweh is my shepherd')
    expect(html).toContain('I lack nothing')
    expect(html).toContain('Not in WEB at this verse number')
    expect(html).not.toMatch(/>KJV</)
  })
})

describe('compareOrderNote', () => {
  it('says the order of each verse’s lines', () => {
    expect(compareOrderNote([kjv, web, bsb])).toBe('Each verse shows KJV, then WEB, then BSB.')
  })
})
