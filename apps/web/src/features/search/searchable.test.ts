import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { getTranslation, storeTranslation } from '../../db/bible-store.ts'
import { db } from '../../db/database.ts'
import type { TranslationManifest } from '../bible/types.ts'
import { loadSearchable } from './searchable.ts'
import { searchVerses } from './text-search.ts'

const entry = { id: 'kjv', abbreviation: 'KJV', name: 'King James Version', bytes: 1 } as TranslationManifest

beforeEach(async () => {
  await db.delete()
  await db.open()
})

it('loads a stored translation in Bible order, not database order', async () => {
  // Database order sorts book ids as text: "1CH" < "GEN" < "JHN".
  await storeTranslation(entry, 'v1', {
    id: 'kjv',
    books: [
      { id: 'GEN', chapters: [{ n: 1, blocks: [{ k: 'p', c: [{ v: 1 }, 'God created light.'] }] }] },
      { id: '1CH', chapters: [{ n: 16, blocks: [{ k: 'p', c: [{ v: 34 }, 'O give thanks; his mercy endureth.'] }] }] },
      { id: 'JHN', chapters: [{ n: 1, blocks: [{ k: 'p', c: [{ v: 5 }, 'And the light shineth in darkness.'] }] }] },
    ],
  })
  const verses = await loadSearchable((await getTranslation('kjv'))!)
  expect(verses.map((v) => v.bookId)).toEqual(['GEN', '1CH', 'JHN'])
  expect(searchVerses(verses, 'light').map((v) => v.bookId)).toEqual(['GEN', 'JHN'])
})
