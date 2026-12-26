import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import type { Manifest, TranslationFile } from '../src/features/bible/types.ts'
import { versesOf } from '../src/features/bible/verses.ts'
import { validateTranslation } from '../src/features/download/validate.ts'
import { prepare, searchVerses } from '../src/features/search/text-search.ts'
import { dailyVerses } from '../src/features/today/verse-of-the-day.ts'

const generated = resolve(dirname(fileURLToPath(import.meta.url)), '../public/bibles')

// The app runs this same check on every download, so the build output must pass it.
it.skipIf(!existsSync(resolve(generated, 'manifest.json')))('generated translation files match the manifest', () => {
  const manifest: Manifest = JSON.parse(readFileSync(resolve(generated, 'manifest.json'), 'utf8'))
  for (const translation of manifest.translations) {
    const data: unknown = JSON.parse(readFileSync(resolve(generated, translation.file), 'utf8'))
    expect(validateTranslation(data, translation)).toEqual([])
  }
  // Reads every Bible file (18, about 170 MB of JSON): longer than the default 5 seconds when other tests run alongside.
}, 30_000)

it.skipIf(!existsSync(resolve(generated, 'manifest.json')))('every verse of the day has text in every translation', () => {
  const manifest: Manifest = JSON.parse(readFileSync(resolve(generated, 'manifest.json'), 'utf8'))
  for (const translation of manifest.translations) {
    const data: TranslationFile = JSON.parse(readFileSync(resolve(generated, translation.file), 'utf8'))
    for (const ref of dailyVerses) {
      const chapter = data.books.find((book) => book.id === ref.bookId)?.chapters[ref.chapter - 1]
      // A combined verse (Tamil TCV joins Psalm 1:1–2) has its text under an earlier number, which
      // the Today page shows instead.
      const text = chapter && versesOf(chapter).findLast((verse) => verse.n <= ref.verse && verse.text)?.text
      expect(text, `${translation.id} ${ref.bookId} ${ref.chapter}:${ref.verse}`).toBeTruthy()
    }
  }
  // Reads every Bible file too, like the test above.
}, 30_000)

it.skipIf(!existsSync(resolve(generated, 'kjv.json')))('searches the whole KJV quickly', () => {
  const data: TranslationFile = JSON.parse(readFileSync(resolve(generated, 'kjv.json'), 'utf8'))
  const verses = prepare(
    data.books.flatMap((book) =>
      book.chapters.flatMap((chapter) =>
        versesOf(chapter).map((verse) => ({ bookId: book.id, chapter: chapter.n, verse: verse.n, text: verse.text })),
      ),
    ),
  )
  expect(verses).toHaveLength(31102)
  const started = performance.now()
  const love = searchVerses(verses, 'love')
  const loveGod = searchVerses(verses, 'love God')
  const elapsed = performance.now() - started
  expect(love.length).toBeGreaterThan(400)
  expect(loveGod.length).toBeGreaterThan(20)
  expect(loveGod.length).toBeLessThan(love.length)
  expect(elapsed).toBeLessThan(200)
})
