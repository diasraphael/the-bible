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
import type {
  Chapter,
  CrossReferencesFile,
  CrossReferencesManifest,
  DictionaryFile,
  DictionaryManifest,
  Manifest,
  TranslationFile,
  TranslationManifest,
  WordStudyFile,
  WordStudyManifest,
} from '../src/features/bible/types.ts'
import { encodeReferences, encodeVerse, type VerseRef } from '../src/features/cross-references/codes.ts'
import { versesOf } from '../src/features/bible/verses.ts'
import { verseBlocksOf } from '../src/features/reader/verse-parts.ts'
import { dictionaryKey } from '../src/features/study/dictionary-key.ts'
import type { HardWordsData } from '../src/features/study/hard-words.ts'
import { parseCrossReferences, type Row } from './cross-references.ts'
import { readZld, toDictionaryEntry } from './easton.ts'
import { checkHardWords } from './hard-words.ts'
import { parseUsfx } from './usfx.ts'
import { applySourceFixes, type SourceFix } from './source-fixes.ts'
import { parseKjvTags, parseStrongsScript, toEntry, unrendered } from './word-study.ts'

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
  /** eBible's BookNames.xml, for a translation not in English: its names become `bookNames`. */
  bookNamesFile?: string
  /** Which BookNames.xml name to show. `long` (the default) is the plain name in the Tamil and
   *  Malayalam IRV; in other translations it is a heading ("the Gospel written by John"), and
   *  `short` is the plain name. */
  bookNameField?: 'short' | 'long'
  /** Books whose `short` name is cut off in the source ("యెహో" for "యెహోషువ"): use `long`. */
  bookNamesFromLong?: string[]
  /** Names the source has only clipped or inside a heading, spelled as the translation does. */
  bookNameFixes?: Record<string, string>
  /** Markup errors in the source, corrected before parsing (see source-fixes.ts). */
  sourceFixes?: SourceFix[]
}

const sources: SourceConfig[] = JSON.parse(readFileSync(resolve(sourcesDir, 'translations.json'), 'utf8'))

type CrossReferencesConfig = Omit<CrossReferencesManifest, 'file' | 'bytes' | 'textHash' | 'verses' | 'references'> & {
  /** Source file under data/sources. */
  file: string
  /** Leave out references with fewer votes. */
  minVotes: number
  licenseNote: string
}
const crossReferencesConfig: CrossReferencesConfig = JSON.parse(readFileSync(resolve(sourcesDir, 'cross-references.json'), 'utf8'))

type WordStudyConfig = Omit<WordStudyManifest, 'file' | 'bytes' | 'textHash' | 'verses' | 'words'> & {
  /** The translation whose Strong's numbers link verses to words. */
  tagsFrom: string
  greekFile: string
  hebrewFile: string
  licenseNote: string
}
const wordStudyConfig: WordStudyConfig = JSON.parse(readFileSync(resolve(sourcesDir, 'word-study.json'), 'utf8'))

type DictionaryConfig = Omit<DictionaryManifest, 'file' | 'bytes' | 'textHash' | 'entries'> & {
  /** The SWORD module's files under data/sources, without their extensions. */
  files: string
  licenseNote: string
}
const dictionaryConfig: DictionaryConfig = JSON.parse(readFileSync(resolve(sourcesDir, 'dictionary.json'), 'utf8'))
const dictionaryFiles = ['idx', 'dat', 'zdx', 'zdt'].map((ext) => resolve(sourcesDir, `${dictionaryConfig.files}.${ext}`))

function hashInputs(): string {
  const hash = createHash('sha256')
  const files = [
    resolve(sourcesDir, 'translations.json'),
    resolve(sourcesDir, 'cross-references.json'),
    resolve(sourcesDir, crossReferencesConfig.file),
    ...['cross-references.ts', '../src/features/cross-references/codes.ts'].map((f) => resolve(scriptsDir, f)),
    resolve(sourcesDir, 'word-study.json'),
    resolve(sourcesDir, wordStudyConfig.greekFile),
    resolve(sourcesDir, wordStudyConfig.hebrewFile),
    resolve(scriptsDir, 'word-study.ts'),
    resolve(sourcesDir, 'dictionary.json'),
    ...dictionaryFiles,
    resolve(sourcesDir, 'hard-words.json'),
    ...['easton.ts', 'hard-words.ts', '../src/features/study/dictionary-key.ts'].map((f) => resolve(scriptsDir, f)),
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
): { verseTotal: number; empty: string[]; joined: number } {
  let verseTotal = 0
  const empty: string[] = []
  // Empty because a combined verse before them ("3-5") carries their text: counted, not listed.
  let joined = 0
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
      const covered = new Set<number>()
      for (const block of chapter.blocks) {
        for (const inline of block.c) {
          if (typeof inline === 'object' && 'v' in inline && inline.to) for (let n = inline.v + 1; n <= inline.to; n++) covered.add(n)
        }
      }
      verses.forEach((verse, i) => {
        if (verse.n !== i + 1) fail(`${translationId} ${book.id} ${chapter.n}: expected verse ${i + 1}, found ${verse.n}`)
        if (!verse.text && covered.has(verse.n)) {
          if (!allowEmptyVerses) fail(`${translationId} ${book.id} ${chapter.n}:${verse.n}: empty verse (in a combined verse)`)
          joined++
        } else if (!verse.text) {
          if (!allowEmptyVerses) fail(`${translationId} ${book.id} ${chapter.n}:${verse.n}: empty verse`)
          empty.push(`${book.id} ${chapter.n}:${verse.n}`)
        }
      })
      verseTotal += verses.length
    })
  }
  return { verseTotal, empty, joined }
}

/** Book names from an eBible BookNames.xml; every one of the 66 books must have one. */
function readBookNames(translationId: string, config: SourceConfig & { bookNamesFile: string }): Partial<Record<BookId, string>> {
  const { bookNamesFile, bookNameField = 'long', bookNamesFromLong = [], bookNameFixes = {} } = config
  const xml = readFileSync(resolve(sourcesDir, bookNamesFile), 'utf8')
  const names: Partial<Record<BookId, string>> = {}
  for (const match of xml.matchAll(/<book code="([0-9A-Z]{3})"[^>]*>/g)) {
    const code = match[1]!
    if (!books.some((book) => book.id === code)) continue
    const field = bookNamesFromLong.includes(code) ? 'long' : bookNameField
    const name = new RegExp(`\\b${field}="([^"]+)"`).exec(match[0])?.[1]?.trim()
    if (name) names[code as BookId] = name
  }
  for (const [code, name] of Object.entries(bookNameFixes)) {
    if (!books.some((book) => book.id === code)) fail(`${translationId}: book name fix for unknown book ${code}`)
    names[code as BookId] = name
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
  /** Each English Bible's words, lower case, to check the hard-words list against. */
  const englishWords = new Map<string, Set<string>>()

  for (const source of sources) {
    const { file: sourceFile, allowEmptyVerses = false, versePerParagraph = false, bookNamesFile, bookNameField: _field, bookNamesFromLong: _fromLong, bookNameFixes: _fixes, sourceFixes = [], ...config } = source
    const started = Date.now()
    let xml = gunzipSync(readFileSync(resolve(sourcesDir, sourceFile))).toString('utf8')
    try {
      xml = applySourceFixes(xml, sourceFixes)
    } catch (error) {
      fail(`${config.id}: ${(error as Error).message}`)
    }
    const { books: parsed, problems } = parseUsfx(xml)
    if (problems.length > 0) fail(`${config.id}: ${problems.length} problems, first: ${problems[0]}`)
    if (versePerParagraph) {
      for (const chapters of parsed.values()) for (const chapter of chapters) chapter.blocks = verseBlocksOf(chapter.blocks)
    }

    const { verseTotal: verseCount, empty, joined } = validate(config.id, parsed, allowEmptyVerses)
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

    if (config.language === 'en') {
      const words = new Set<string>()
      for (const book of translation.books) {
        for (const chapter of book.chapters) {
          for (const verse of versesOf(chapter)) for (const word of verse.text.toLowerCase().match(/[a-z]+/g) ?? []) words.add(word)
        }
      }
      englishWords.set(config.id, words)
    }

    const perChapter = new Map<string, number>()
    const entry: TranslationManifest = {
      ...config,
      ...(bookNamesFile ? { bookNames: readBookNames(config.id, { ...source, bookNamesFile }) } : {}),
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
    if (joined > 0) console.log(`  ${joined} verse ${joined === 1 ? 'number is' : 'numbers are'} inside combined verses ("3–5") in ${config.abbreviation}`)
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

  manifest.crossReferences = buildCrossReferences(verseCounts.get('kjv')!)
  manifest.wordStudy = buildWordStudy()
  const dictionary = buildDictionary()
  manifest.dictionary = dictionary.entry
  checkHardWordsList(englishWords, dictionary.keys)
  writeFileSync(manifestPath, JSON.stringify(manifest))
}

/**
 * Cross references, checked against the KJV's chapters and verses (the versification every
 * translation here follows closely). A reference to a verse the KJV doesn't have is dropped and
 * reported; more than a few means the source changed shape, and fails the build.
 */
function buildCrossReferences(kjvVerses: Map<string, number>): CrossReferencesManifest {
  const started = Date.now()
  const { file: sourceFile, minVotes, licenseNote: _licenseNote, ...config } = crossReferencesConfig
  const text = gunzipSync(readFileSync(resolve(sourcesDir, sourceFile))).toString('utf8')
  const rows = parseCrossReferences(text, minVotes)
  const exists = ({ bookId, chapter, verse }: VerseRef) => verse >= 1 && verse <= (kjvVerses.get(`${bookId} ${chapter}`) ?? 0)
  // A verse one past the end of a KJV chapter is the second half of the KJV's last verse in a
  // versification that splits it (3 John 1:15 is the end of the KJV's 1:14).
  const fit = (ref: VerseRef): VerseRef => (ref.verse === (kjvVerses.get(`${ref.bookId} ${ref.chapter}`) ?? -1) + 1 ? { ...ref, verse: ref.verse - 1 } : ref)
  const dropped: string[] = []
  const byVerse = new Map<number, Row[]>()
  for (const source of rows) {
    const row: Row = {
      ...source,
      from: fit(source.from),
      to: { start: fit(source.to.start), ...(source.to.end ? { end: fit(source.to.end) } : {}) },
    }
    const { start, end } = row.to
    if (!exists(row.from) || !exists(start) || (end && (!exists(end) || encodeVerse(end) <= encodeVerse(start)))) {
      dropped.push(`${row.from.bookId} ${row.from.chapter}:${row.from.verse} → ${start.bookId} ${start.chapter}:${start.verse}`)
      continue
    }
    const code = encodeVerse(row.from)
    const list = byVerse.get(code) ?? []
    list.push(row)
    byVerse.set(code, list)
  }
  if (dropped.length > 50) fail(`cross references: ${dropped.length} refer to verses the KJV doesn't have, first: ${dropped[0]}`)

  const file: CrossReferencesFile = { schema: 1, verses: {} }
  for (const [code, list] of [...byVerse].sort(([a], [b]) => a - b)) {
    // Strongest first; equal votes keep the source's order.
    file.verses[code] = encodeReferences(list.sort((a, b) => b.votes - a.votes).map((row) => row.to))
  }
  const json = JSON.stringify(file)
  const name = 'cross-references.json'
  writeFileSync(resolve(outDir, name), json)
  const references = rows.length - dropped.length
  const entry: CrossReferencesManifest = {
    ...config,
    file: name,
    bytes: Buffer.byteLength(json),
    textHash: createHash('sha256').update(json).digest('hex').slice(0, 16),
    verses: byVerse.size,
    references,
  }
  console.log(
    `✓ Cross references: ${references} for ${byVerse.size} verses, ${(entry.bytes / 1e6).toFixed(1)} MB, ${Date.now() - started} ms`,
  )
  if (dropped.length > 0) console.log(`  ${dropped.length} dropped (verse not in the KJV): ${dropped.join('; ')}`)
  return entry
}

/**
 * The Hebrew and Greek words behind each verse: the KJV's Strong's numbers, and the dictionary
 * entries they point to (only those used). Every number must have an entry.
 */
function buildWordStudy(): WordStudyManifest {
  const started = Date.now()
  const { tagsFrom, greekFile, hebrewFile, licenseNote: _licenseNote, ...config } = wordStudyConfig
  const read = (file: string) => gunzipSync(readFileSync(resolve(sourcesDir, file))).toString('utf8')
  const dictionary = { ...parseStrongsScript(read(greekFile)), ...parseStrongsScript(read(hebrewFile)) }
  const source = sources.find((s) => s.id === tagsFrom)
  if (!source) fail(`word study: no translation ${tagsFrom}`)
  const tags = parseKjvTags(read(source.file))

  const file: WordStudyFile = { schema: 1, words: {}, verses: {} }
  const missing = new Set<string>()
  for (const [code, words] of [...tags].sort(([a], [b]) => a - b)) {
    const kept: [string, string][] = []
    for (const [key, english] of words) {
      const found = dictionary[key]
      if (!found) {
        missing.add(key)
        continue
      }
      const entry = (file.words[key] ??= toEntry(found))
      // Hebrew in the Old Testament, Greek in the New: a mismatch means the tags are misread.
      if (code < 40_000_000 !== key.startsWith('H')) fail(`word study: ${key} in verse ${code}`)
      if (!unrendered(entry)) kept.push([key, english])
    }
    if (kept.length > 0) file.verses[code] = kept
  }
  // Entries only reached through unrendered words are not needed.
  const used = new Set(Object.values(file.verses).flatMap((words) => words.map(([key]) => key)))
  for (const key of Object.keys(file.words)) if (!used.has(key)) delete file.words[key]
  if (missing.size > 20) fail(`word study: ${missing.size} Strong's numbers have no dictionary entry, first: ${[...missing][0]}`)

  const json = JSON.stringify(file)
  const name = 'word-study.json'
  writeFileSync(resolve(outDir, name), json)
  const entry: WordStudyManifest = {
    ...config,
    file: name,
    bytes: Buffer.byteLength(json),
    textHash: createHash('sha256').update(json).digest('hex').slice(0, 16),
    verses: Object.keys(file.verses).length,
    words: used.size,
  }
  console.log(`✓ Word study: ${entry.words} words for ${entry.verses} verses, ${(entry.bytes / 1e6).toFixed(1)} MB, ${Date.now() - started} ms`)
  if (missing.size > 0) console.log(`  ${missing.size} Strong's numbers without an entry: ${[...missing].join(', ')}`)
  return entry
}

/**
 * Easton's Bible Dictionary, from CrossWire's SWORD module: each entry's paragraphs as plain
 * text, by lookup key. The few headwords the module lists twice are joined.
 */
function buildDictionary(): { entry: DictionaryManifest; keys: Set<string> } {
  const started = Date.now()
  const { files: _files, licenseNote: _licenseNote, ...config } = dictionaryConfig
  const [idx, dat, zdx, zdt] = dictionaryFiles.map((file) => readFileSync(file)) as [Buffer, Buffer, Buffer, Buffer]
  const file: DictionaryFile = { schema: 1, entries: {} }
  const joined: string[] = []
  for (const [key, tei] of readZld({ idx, dat, zdx, zdt })) {
    const [title, paragraphs] = toDictionaryEntry(tei)
    if (!title || paragraphs.length === 0) fail(`dictionary: ${key} has no text`)
    const lookup = dictionaryKey(key)
    const same = file.entries[lookup]
    if (same) {
      same[1].push(...paragraphs)
      joined.push(title)
    } else {
      file.entries[lookup] = [title, paragraphs]
    }
  }
  const entries = Object.keys(file.entries).length
  if (entries < 3900 || joined.length > 5) fail(`dictionary: ${entries} entries, ${joined.length} joined; the module changed shape`)
  const json = JSON.stringify(file)
  const name = 'dictionary.json'
  writeFileSync(resolve(outDir, name), json)
  const entry: DictionaryManifest = {
    ...config,
    file: name,
    bytes: Buffer.byteLength(json),
    textHash: createHash('sha256').update(json).digest('hex').slice(0, 16),
    entries,
  }
  console.log(`✓ Dictionary: ${entries} entries, ${(entry.bytes / 1e6).toFixed(1)} MB, ${Date.now() - started} ms`)
  if (joined.length > 0) console.log(`  Listed twice in the module, joined: ${joined.join(', ')}`)
  return { entry, keys: new Set(Object.keys(file.entries)) }
}

/** The hard-words list is part of the app, not a download: check it, and stop on any problem. */
function checkHardWordsList(englishWords: Map<string, Set<string>>, dictionary: Set<string>) {
  const data: HardWordsData = JSON.parse(readFileSync(resolve(sourcesDir, 'hard-words.json'), 'utf8'))
  const problems = checkHardWords(data, englishWords, dictionary)
  if (problems.length > 0) fail(`hard words: ${problems.length} problems:\n  ${problems.join('\n  ')}`)
  const count = data.quiet.length + data.words.length + data.senses.length
  console.log(`✓ Hard words: ${count} entries and ${Object.keys(data.verbs).length} verb forms, all in the Bibles`)
}

build()
