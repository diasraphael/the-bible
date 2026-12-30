import { describe, expect, it } from 'vitest'
import { languageProps, textDirection } from './text-direction'

describe('textDirection', () => {
  it('knows right-to-left languages, with or without a region or script', () => {
    for (const language of ['ar', 'fa', 'ur', 'he', 'ckb', 'ar-EG', 'FA']) expect(textDirection(language)).toBe('rtl')
  })

  it('treats every other language, and none, as left to right', () => {
    for (const language of ['en', 'zh-Hans', 'hi', 'sw', undefined]) expect(textDirection(language)).toBe('ltr')
  })

  it('gives lang and dir together', () => {
    expect(languageProps('ur')).toEqual({ lang: 'ur', dir: 'rtl' })
    expect(languageProps('en')).toEqual({ lang: 'en', dir: 'ltr' })
  })
})
