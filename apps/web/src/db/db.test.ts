import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TranslationFile, TranslationManifest } from '../features/bible/types.ts'
import {
  applyManifest,
  deleteTranslation,
  getChapter,
  getChapterVerses,
  getTranslation,
  getVerses,
  hasNewerText,
  listTranslations,
  storeTranslation,
} from './bible-store.ts'
import { db } from './database.ts'
import {
  getChapterBookmarks,
  getChapterHighlights,
  getHighlight,
  getLastReadingProgress,
  getNote,
  getSetting,
  listBookmarks,
  listHighlights,
  listNotes,
  removeBookmark,
  removeHighlight,
  saveBookmark,
  saveHighlight,
  saveNote,
  saveReadingProgress,
  setSetting,
} from './user-store.ts'

const entry = (id: string): TranslationManifest => ({
  id,
  abbreviation: id.toUpperCase(),
  name: `Test ${id}`,
  language: 'en',
  license: 'Public Domain',
  licenseNote: '',
  source: { name: 'test', url: 'https://example.org', date: '2026-01-01' },
  file: `${id}.json`,
  bytes: 0,
  textHash: 'text-1',
  verseCount: 3,
  books: [],
})

const file = (id: string, word = 'beginning'): TranslationFile => ({
  id,
  books: [
    {
      id: 'GEN',
      chapters: [
        {
          n: 1,
          blocks: [
            { k: 's', c: ['The Creation'] },
            { k: 'p', c: [{ v: 1 }, `In the ${word} God created the heaven and the earth. `, { v: 2 }, 'And the earth was ', { t: 'without form', i: 1 }, '.'] },
          ],
        },
      ],
    },
    { id: 'PSA', chapters: [{ n: 1, blocks: [{ k: 'q1', c: [{ v: 1 }, 'Blessed is the man'] }] }] },
  ],
})

/** Every call to Date.now() is later than the last, so saves never share a timestamp. */
function tickingClock() {
  let now = 1_000_000
  vi.spyOn(Date, 'now').mockImplementation(() => ++now)
}

const john316 = { bookId: 'JHN', chapter: 3, verse: 16 } as const

beforeEach(async () => {
  await db.delete()
  await db.open()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Bible text', () => {
  it('stores a translation and reads back chapters and verses', async () => {
    await storeTranslation(entry('kjv'), 'v1', file('kjv'))

    const chapter = await getChapter('kjv', 'GEN', 1)
    expect(chapter?.blocks).toEqual(file('kjv').books[0]!.chapters[0]!.blocks)
    expect(await getChapterVerses('kjv', 'GEN', 1)).toEqual([
      { translationId: 'kjv', bookId: 'GEN', chapter: 1, verse: 1, text: 'In the beginning God created the heaven and the earth.' },
      { translationId: 'kjv', bookId: 'GEN', chapter: 1, verse: 2, text: 'And the earth was without form.' },
    ])
    expect(await getTranslation('kjv')).toMatchObject({ abbreviation: 'KJV', status: 'downloaded', version: 'v1' })
    const verses = await getVerses('kjv', [
      { bookId: 'PSA', chapter: 1, verse: 1 },
      { bookId: 'GEN', chapter: 9, verse: 9 },
      { bookId: 'GEN', chapter: 1, verse: 2 },
    ])
    expect(verses.map((v) => v?.text)).toEqual(['Blessed is the man', undefined, 'And the earth was without form.'])
  })

  it('keeps translations apart and replaces one without touching another', async () => {
    await storeTranslation(entry('kjv'), 'v1', file('kjv'))
    await storeTranslation(entry('web'), 'v1', file('web'))
    await storeTranslation(entry('kjv'), 'v2', file('kjv', 'start'))

    expect((await getChapterVerses('kjv', 'GEN', 1))[0]!.text).toMatch(/In the start/)
    expect((await getChapterVerses('web', 'GEN', 1))[0]!.text).toMatch(/In the beginning/)
    expect(await db.verses.count()).toBe(6)
  })

  it('deletes a translation and its text only', async () => {
    await storeTranslation(entry('kjv'), 'v1', file('kjv'))
    await storeTranslation(entry('web'), 'v1', file('web'))
    await saveBookmark(john316)
    await deleteTranslation('kjv')

    expect((await listTranslations()).map((t) => t.id)).toEqual(['web'])
    expect(await getChapter('kjv', 'GEN', 1)).toBeUndefined()
    expect(await getChapterVerses('kjv', 'GEN', 1)).toEqual([])
    expect(await getChapter('web', 'PSA', 1)).toBeDefined()
    expect(await listBookmarks()).toHaveLength(1)
  })

  it('takes new names, credits and links from a newer manifest without new text', async () => {
    await storeTranslation({ ...entry('irv'), attribution: 'Old credit', bookNames: { GEN: 'Old' } }, 'v1', file('irv'))
    await storeTranslation(entry('kjv'), 'v1', file('kjv'))
    const newer = { ...entry('irv'), attribution: 'New credit', sourceUrl: 'https://example.org/irv' }
    await applyManifest({ schema: 1, generatedFrom: 'v2', translations: [newer] })

    const irv = (await getTranslation('irv'))!
    expect(irv).toMatchObject({ attribution: 'New credit', sourceUrl: 'https://example.org/irv', version: 'v1', textHash: 'text-1' })
    expect(irv.bookNames).toBeUndefined()
    expect(await getChapterVerses('irv', 'GEN', 1)).toHaveLength(2)
    expect((await getTranslation('kjv'))!.name).toBe('Test kjv')
  })

  it('tells when the manifest has a newer text', async () => {
    await storeTranslation(entry('kjv'), 'v1', file('kjv'))
    const record = (await getTranslation('kjv'))!
    expect(hasNewerText(record, entry('kjv'))).toBe(false)
    expect(hasNewerText(record, { ...entry('kjv'), textHash: 'text-2' })).toBe(true)
    expect(hasNewerText(record, undefined)).toBe(false)
  })

  it('learns the text of a translation stored before text hashes, when the build is the same', async () => {
    await storeTranslation(entry('kjv'), 'v1', file('kjv'))
    await storeTranslation(entry('web'), 'v1', file('web'))
    await db.translations.toCollection().modify((record) => void delete record.textHash)
    await applyManifest({ schema: 1, generatedFrom: 'v1', translations: [{ ...entry('kjv'), textHash: 'text-7' }] })
    expect((await getTranslation('kjv'))!.textHash).toBe('text-7')
    await applyManifest({ schema: 1, generatedFrom: 'v2', translations: [{ ...entry('web'), textHash: 'text-7' }] })
    // A later build may have changed the text: unknown, so no update is offered for it.
    expect((await getTranslation('web'))!.textHash).toBeUndefined()
  })

  it('refuses a file that does not match its manifest entry', async () => {
    await expect(storeTranslation(entry('kjv'), 'v1', file('web'))).rejects.toThrow(/expected "kjv"/)
  })
})

describe('User data', () => {
  it('saves, lists and removes a bookmark, reviving the same record', async () => {
    const saved = await saveBookmark(john316)
    expect(await getChapterBookmarks('JHN', 3)).toEqual([saved])

    await removeBookmark(john316)
    expect(await getChapterBookmarks('JHN', 3)).toEqual([])
    expect(await listBookmarks()).toEqual([])
    expect((await db.bookmarks.get(saved.id))?.deletedAt).not.toBeNull()

    const again = await saveBookmark(john316)
    expect(again.id).toBe(saved.id)
    expect(await db.bookmarks.count()).toBe(1)
  })

  it('lists bookmarks newest first', async () => {
    tickingClock()
    await saveBookmark({ bookId: 'GEN', chapter: 1, verse: 1 })
    await saveBookmark(john316)
    expect((await listBookmarks()).map((b) => b.bookId)).toEqual(['JHN', 'GEN'])
  })

  it('keeps one highlight per verse and changes its color', async () => {
    await saveHighlight(john316, 'yellow')
    await saveHighlight(john316, 'blue')
    await saveHighlight({ ...john316, verse: 17 }, 'pink')
    expect((await getChapterHighlights('JHN', 3)).map((h) => [h.verse, h.color])).toEqual([
      [16, 'blue'],
      [17, 'pink'],
    ])

    await removeHighlight(john316)
    expect((await getChapterHighlights('JHN', 3)).map((h) => h.verse)).toEqual([17])
    expect(await getHighlight(john316)).toBeUndefined()
  })

  it('lists highlights and notes newest first, without removed ones', async () => {
    tickingClock()
    const genesis = { bookId: 'GEN', chapter: 1, verse: 1 } as const
    await saveHighlight(john316, 'yellow')
    await saveHighlight(genesis, 'green')
    await saveHighlight(john316, 'pink')
    expect((await listHighlights()).map((h) => [h.bookId, h.color])).toEqual([
      ['JHN', 'pink'],
      ['GEN', 'green'],
    ])
    await removeHighlight(john316)
    expect((await listHighlights()).map((h) => h.bookId)).toEqual(['GEN'])

    await saveNote(genesis, 'Beginning')
    await saveNote(john316, 'Loved')
    await saveNote(genesis, 'In the beginning')
    expect((await listNotes()).map((n) => n.body)).toEqual(['In the beginning', 'Loved'])
  })

  it('saves a note and removes it when emptied', async () => {
    await saveNote(john316, 'God so loved')
    expect((await getNote(john316))?.body).toBe('God so loved')

    await saveNote(john316, '   ')
    expect(await getNote(john316)).toBeUndefined()
  })

  it('remembers the last reading position across translations', async () => {
    tickingClock()
    await saveReadingProgress('kjv', { bookId: 'GEN', chapter: 1, verse: 1 })
    await saveReadingProgress('web', { bookId: 'PSA', chapter: 23, verse: 1 })
    await saveReadingProgress('kjv', john316)

    expect(await getLastReadingProgress()).toMatchObject({ translationId: 'kjv', ...john316 })
    expect(await db.readingProgress.count()).toBe(2)
  })

  it('reads settings with a fallback', async () => {
    expect(await getSetting('textSize', 18)).toBe(18)
    await setSetting('textSize', 20)
    expect(await getSetting('textSize', 18)).toBe(20)
  })
})
