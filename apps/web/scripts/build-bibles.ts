/**
 * Build the downloadable Bible files from the vendored USFX sources.
 *
 *   data/sources/translations.json + *.xml.gz  ->  public/bibles/manifest.json
 *                                                  public/bibles/<translation>.json
 *
 * Run with `npm run build:bibles`. Skips work when sources and scripts are unchanged.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { books, type BookId } from '../src/features/bible/books.ts'
import type { Chapter, Manifest, TranslationFile, TranslationManifest } from '../src/features/bible/types.ts'
import { versesOf } from '../src/features/bible/verses.ts'
import { verseBlocksOf } from '../src/features/reader/verse-parts.ts'
import { parseUsfx } from './usfx.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const sourcesDir = resolve(root, 'data/sources')
const outDir = resolve(root, 'apps/web/public/bibles')
const scriptsDir = dirname(fileURLToPath(import.meta.url))

/** Total verses in the Protestant canon (KJV versification). */
const KJV_VERSE_TOTAL = 31102

type SourceConfig = Omit<TranslationManifest, 'file' | 'bytes' | 'textHash' | 'verseCount' | 'books'> & {
  /** Source file under data/sources. */
  file: string
  /** Critical-text translations such as WEB leave some verses empty (with a footnote in the source). */
  allowEmptyVerses?: boolean
  /** The source has no paragraph breaks (one block per chapter): give each verse its own paragraph. */
  versePerParagraph?: boolean
  /** eBible's BookNames.xml, for a translation not in English: its `long` names become `bookNames`. */
  bookNamesFile?: string
}

const sources: SourceConfig[] = JSON.parse(readFileSync(resolve(sourcesDir, 'translations.json'), 'utf8'))

function hashInputs(): string {
  const hash = createHash('sha256')
  const files = [
    resolve(sourcesDir, 'translations.json'),
    ...sources.flatMap((s) => [s.file, ...(s.bookNamesFile ? [s.bookNamesFile] : [])].map((f) => resolve(sourcesDir, f))),
    ...['build-bibles.ts', 'usfx.ts'].map((f) => resolve(scriptsDir, f)),
    resolve(scriptsDir, '../src/features/bible/books.ts'),
    resolve(scriptsDir, '../src/features/bible/verses.ts'),
    resolve(scriptsDir, '../src/features/reader/verse-parts.ts'),
  ]
  for (const file of files) hash.update(readFileSync(file))
  return hash.digest('hex').slice(0, 16)
}

function fail(message: string): never {
  console.error(`\n✗ ${message}`)
  process.exit(1)
}

/** Structural checks. Anything that fails here would break reading, so we stop the build. */
function validate(
  translationId: string,
  parsed: Map<BookId, Chapter[]>,
  allowEmptyVerses: boolean,
): { verseTotal: number; empty: string[] } {
  let verseTotal = 0
  const empty: string[] = []
  for (const book of books) {
    const chapters = parsed.get(book.id)
    if (!chapters) fail(`${translationId}: missing book ${book.id}`)
    if (chapters.length !== book.chapters) {
      fail(`${translationId} ${book.id}: expected ${book.chapters} chapters, found ${chapters.length}`)
    }
    chapters.forEach((chapter, index) => {
      if (chapter.n !== index + 1) fail(`${translationId} ${book.id}: chapter ${chapter.n} out of order`)
      const verses = versesOf(chapter)
      if (verses.length === 0) fail(`${translationId} ${book.id} ${chapter.n}: no verses`)
      verses.forEach((verse, i) => {
        if (verse.n !== i + 1) fail(`${translationId} ${book.id} ${chapter.n}: expected verse ${i + 1}, found ${verse.n}`)
        if (!verse.text) {
          if (!allowEmptyVerses) fail(`${translationId} ${book.id} ${chapter.n}:${verse.n}: empty verse`)
          empty.push(`${book.id} ${chapter.n}:${verse.n}`)
        }
      })
      verseTotal += verses.length
    })
  }
  return { verseTotal, empty }
}

/** Long book names from an eBible BookNames.xml; every one of the 66 books must have one. */
function readBookNames(translationId: string, file: string): Partial<Record<BookId, string>> {
  const xml = readFileSync(resolve(sourcesDir, file), 'utf8')
  const names: Partial<Record<BookId, string>> = {}
  for (const match of xml.matchAll(/<book code="([0-9A-Z]{3})"[^>]*\blong="([^"]+)"/g)) {
    if (books.some((book) => book.id === match[1])) names[match[1] as BookId] = match[2]!.trim()
  }
  const missing = books.filter((book) => !names[book.id]).map((book) => book.id)
  if (missing.length > 0) fail(`${translationId}: no book name for ${missing.join(', ')}`)
  return names
}

function build() {
  const generatedFrom = hashInputs()
  const manifestPath = resolve(outDir, 'manifest.json')
  if (existsSync(manifestPath)) {
    const existing: Manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
    if (existing.generatedFrom === generatedFrom) {
      console.log('Bible files are up to date.')
      return
    }
  }

  rmSync(outDir, { recursive: true, force: true })
  const manifest: Manifest = { schema: 1, generatedFrom, translations: [] }
  const verseCounts = new Map<string, Map<string, number>>()

  for (const { file: sourceFile, allowEmptyVerses = false, versePerParagraph = false, bookNamesFile, ...config } of sources) {
    const started = Date.now()
    const xml = gunzipSync(readFileSync(resolve(sourcesDir, sourceFile))).toString('utf8')
    const { books: parsed, problems } = parseUsfx(xml)
    if (problems.length > 0) fail(`${config.id}: ${problems.length} problems, first: ${problems[0]}`)
    if (versePerParagraph) {
      for (const chapters of parsed.values()) for (const chapter of chapters) chapter.blocks = verseBlocksOf(chapter.blocks)
    }

    const { verseTotal: verseCount, empty } = validate(config.id, parsed, allowEmptyVerses)
    if (config.id === 'kjv' && verseCount !== KJV_VERSE_TOTAL) {
      fail(`kjv: expected ${KJV_VERSE_TOTAL} verses, found ${verseCount}`)
    }

    const translation: TranslationFile = {
      id: config.id,
      books: books.map((book) => ({ id: book.id, chapters: parsed.get(book.id)! })),
    }
    const json = JSON.stringify(translation)
    const file = `${config.id}.json`
    mkdirSync(outDir, { recursive: true })
    writeFileSync(resolve(outDir, file), json)

    const perChapter = new Map<string, number>()
    const entry: TranslationManifest = {
      ...config,
      ...(bookNamesFile ? { bookNames: readBookNames(config.id, bookNamesFile) } : {}),
      file,
      bytes: Buffer.byteLength(json),
      textHash: createHash('sha256').update(json).digest('hex').slice(0, 16),
      verseCount,
      books: translation.books.map(({ id, chapters }) => {
        let verses = 0
        for (const chapter of chapters) {
          const count = versesOf(chapter).length
          verses += count
          perChapter.set(`${id} ${chapter.n}`, count)
        }
        return { id, chapters: chapters.length, verses }
      }),
    }
    console.log(`✓ ${config.abbreviation}: ${verseCount} verses, ${(entry.bytes / 1e6).toFixed(1)} MB, ${Date.now() - started} ms`)
    if (empty.length > 0) console.log(`  ${empty.length} verses are intentionally empty in ${config.abbreviation}: ${empty.join(', ')}`)
    manifest.translations.push(entry)
    verseCounts.set(config.id, perChapter)
  }

  // Versification differences matter for the compare view, so report them (not an error).
  const base = verseCounts.get('kjv')
  const web = verseCounts.get('web')
  if (base && web) {
    const diffs = [...base].filter(([key, count]) => web.get(key) !== count)
    console.log(
      diffs.length === 0
        ? '✓ KJV and WEB have identical chapter/verse structure'
        : `! KJV and WEB differ in ${diffs.length} chapters: ${diffs.map(([k, c]) => `${k} (KJV ${c}, WEB ${web.get(k)})`).join(', ')}`,
    )
  }

  writeFileSync(manifestPath, JSON.stringify(manifest))
}

build()
