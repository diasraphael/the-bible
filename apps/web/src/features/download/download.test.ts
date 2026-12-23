import 'fake-indexeddb/auto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getChapterVerses, listTranslations } from '../../db/bible-store.ts'
import { db } from '../../db/database.ts'
import type { Manifest, TranslationFile, TranslationManifest } from '../bible/types.ts'
import { downloadTranslation, DownloadError } from './download.ts'
import { validateTranslation } from './validate.ts'

const file: TranslationFile = {
  id: 'kjv',
  books: [
    { id: 'GEN', chapters: [{ n: 1, blocks: [{ k: 'p', c: [{ v: 1 }, 'In the beginning.', { v: 2 }, 'And the earth.'] }] }] },
    { id: 'EXO', chapters: [{ n: 1, blocks: [{ k: 'p', c: [{ v: 1 }, 'Now these are the names.'] }] }] },
  ],
}
const json = JSON.stringify(file)

const entry: TranslationManifest = {
  id: 'kjv',
  abbreviation: 'KJV',
  name: 'King James Version',
  language: 'en',
  license: 'Public Domain',
  licenseNote: '',
  source: { name: 'test', url: 'https://example.org', date: '2026-01-01' },
  file: 'kjv.json',
  bytes: new TextEncoder().encode(json).byteLength,
  verseCount: 3,
  books: [
    { id: 'GEN', chapters: 1, verses: 2 },
    { id: 'EXO', chapters: 1, verses: 1 },
  ],
}

/** A response whose body arrives in small chunks, optionally failing part way. */
function streamed(text: string, { failAfter }: { failAfter?: number } = {}) {
  const bytes = new TextEncoder().encode(text)
  let sent = 0
  return new Response(
    new ReadableStream<Uint8Array>({
      pull(controller) {
        if (failAfter !== undefined && sent >= failAfter) return controller.error(new TypeError('network'))
        if (sent >= bytes.length) return controller.close()
        controller.enqueue(bytes.slice(sent, sent + 50))
        sent += 50
      },
    }),
  )
}

beforeEach(async () => {
  await db.delete()
  await db.open()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('validateTranslation', () => {
  it('accepts a file that matches its manifest entry', () => {
    expect(validateTranslation(file, entry)).toEqual([])
  })

  it('reports missing books, chapters and verses', () => {
    expect(validateTranslation({ ...file, books: file.books.slice(0, 1) }, entry)).toEqual(['Expected 2 books, found 1'])
    expect(validateTranslation(file, { ...entry, books: [{ id: 'GEN', chapters: 2, verses: 3 }, entry.books[1]!] })).toEqual([
      'GEN: expected 2 chapters, found 1',
      'GEN: expected 3 verses, found 2',
    ])
    expect(validateTranslation({ id: 'kjv' }, entry)).toEqual(['Not a translation file'])
  })

  const generated = resolve(import.meta.dirname, '../../../public/bibles')
  it.skipIf(!existsSync(resolve(generated, 'manifest.json')))('accepts the generated KJV and WEB files', () => {
    const manifest: Manifest = JSON.parse(readFileSync(resolve(generated, 'manifest.json'), 'utf8'))
    for (const translation of manifest.translations) {
      const data = JSON.parse(readFileSync(resolve(generated, translation.file), 'utf8'))
      expect(validateTranslation(data, translation)).toEqual([])
    }
  })
})

describe('downloadTranslation', () => {
  it('streams the file with progress, validates it and stores it', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => streamed(json)))
    const progress: number[] = []
    await downloadTranslation(entry, 'v1', { onProgress: ({ received }) => progress.push(received) })

    expect(progress[0]).toBe(0)
    expect(progress.at(-1)).toBe(entry.bytes)
    expect(progress.length).toBeGreaterThan(3)
    expect((await listTranslations()).map((t) => [t.id, t.bytes, t.version])).toEqual([['kjv', entry.bytes, 'v1']])
    expect((await getChapterVerses('kjv', 'GEN', 1)).map((v) => v.text)).toEqual(['In the beginning.', 'And the earth.'])
  })

  it('stores nothing when the connection drops part way', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => streamed(json, { failAfter: 100 })))
    await expect(downloadTranslation(entry, 'v1')).rejects.toMatchObject({ kind: 'network' })
    expect(await db.translations.count()).toBe(0)
    expect(await db.verses.count()).toBe(0)
  })

  it('stores nothing when the file does not match the manifest', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => streamed(json)))
    const wrong = { ...entry, verseCount: 4, books: [{ id: 'GEN', chapters: 1, verses: 3 }, entry.books[1]!] }
    await expect(downloadTranslation(wrong, 'v1')).rejects.toBeInstanceOf(DownloadError)
    expect(await db.translations.count()).toBe(0)
  })

  it('stores nothing when cancelled', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => streamed(json)))
    const controller = new AbortController()
    const download = downloadTranslation(entry, 'v1', {
      signal: controller.signal,
      onProgress: ({ received }) => received > 0 && controller.abort(),
    })
    await expect(download).rejects.toMatchObject({ name: 'AbortError' })
    expect(await db.translations.count()).toBe(0)
  })
})
