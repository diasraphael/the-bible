import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import type { DictionaryManifest } from '../features/bible/types.ts'
import { db } from './database.ts'
import { applyDictionaryManifest, deleteDictionary, getDictionaryArticle, getDictionaryInfo, storeDictionary } from './dictionary-store.ts'

const entry: DictionaryManifest = {
  file: 'dictionary.json',
  bytes: 100,
  textHash: 'abc',
  entries: 2,
  license: 'Public domain',
  attribution: 'Easton (1897)',
  licenseUrl: 'https://example.org/license',
  sourceUrl: 'https://example.org/source',
  source: { name: 'Test', url: 'https://example.org', date: '2026-12-26' },
}

describe('Bible dictionary', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  it('stores articles and finds them by headword, whatever its case or hyphens', async () => {
    await storeDictionary(entry, {
      schema: 1,
      entries: { 'mercy seat': ['Mercy-seat', ['The lid of the ark.']], abba: ['Abba', ['Father.', 'More.']] },
    })
    expect(await getDictionaryArticle('MERCY-SEAT')).toEqual({ title: 'Mercy-seat', paragraphs: ['The lid of the ark.'] })
    expect((await getDictionaryArticle('Abba'))?.paragraphs).toHaveLength(2)
    expect(await getDictionaryArticle('begat')).toBeUndefined()
    expect(await getDictionaryInfo()).toMatchObject({ entries: 2, textHash: 'abc', attribution: 'Easton (1897)' })

    await applyDictionaryManifest({ ...entry, attribution: 'Easton’s Bible Dictionary (1897)' })
    expect((await getDictionaryInfo())?.attribution).toBe('Easton’s Bible Dictionary (1897)')

    await deleteDictionary()
    expect(await getDictionaryInfo()).toBeUndefined()
    expect(await getDictionaryArticle('Abba')).toBeUndefined()
  })
})
