import { encodeVerse } from '../src/features/cross-references/codes.ts'
import { books, type BookId } from '../src/features/bible/books.ts'
import type { OriginalWordEntry } from '../src/features/bible/types.ts'

/**
 * Original-language words for each verse, from the KJV's Strong's numbers, and the Strong's
 * dictionary entries they point to (Open Scriptures' JSON of Strong's Greek and Hebrew
 * dictionaries).
 */

type StrongsJson = Record<string, { lemma?: string; translit?: string; xlit?: string; strongs_def?: string; kjv_def?: string }>

/** Open Scriptures ships each dictionary as a script, `var strongsGreekDictionary = {...};`. */
export function parseStrongsScript(text: string): StrongsJson {
  const start = text.indexOf('{', text.indexOf('= {'))
  const end = text.lastIndexOf('}')
  if (start < 0 || end < start) throw new Error('Not a Strong\'s dictionary script')
  return JSON.parse(text.slice(start, end + 1)) as StrongsJson
}

/** "G25" from "G0025": the dictionaries do not pad their numbers. */
export function strongsKey(tag: string): string {
  const match = /^([GH])0*(\d+)$/.exec(tag)
  if (!match) throw new Error(`Not a Strong's number: ${tag}`)
  return `${match[1]}${match[2]}`
}

/** One dictionary entry as `[word, transliteration, meaning, KJV renderings]`. */
export function toEntry(entry: StrongsJson[string]): OriginalWordEntry {
  const tidy = (text = '') => text.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim().replace(/[;,:]$/, '')
  return [entry.lemma?.trim() ?? '', (entry.translit ?? entry.xlit ?? '').trim(), tidy(entry.strongs_def), tidy(entry.kjv_def)]
}

/** Words the KJV's translators did not render (the Hebrew object marker), left out of the lists. */
export function unrendered(entry: OriginalWordEntry): boolean {
  return /unrepresented in English/.test(entry[3])
}

/**
 * Each verse's tagged words in order, as `[Strong's key, English]`, with a word that comes back
 * in the verse ("should … perish") listed once, its renderings joined.
 */
export function parseKjvTags(usfx: string): Map<number, [string, string][]> {
  const verses = new Map<number, [string, string][]>()
  let bookId: string | null = null
  let chapter = 0
  let code = 0
  // The KJV source also has the Apocrypha (Tobit, ...), which the app leaves out.
  const canon = new Set<string>(books.map((book) => book.id))
  const token = /<book id="(\w+)"|<c id="(\d+)"|<v id="(\d+)"|<w s="([GH]\d+)">([^<]*)<\/w>/g
  for (const match of usfx.matchAll(token)) {
    if (match[1]) {
      bookId = canon.has(match[1]) ? match[1] : null
      chapter = 0
      code = 0
    } else if (match[2]) {
      chapter = Number(match[2])
    } else if (match[3]) {
      code = bookId && chapter ? encodeVerse({ bookId: bookId as BookId, chapter, verse: Number(match[3]) }) : 0
    } else if (match[4] && code) {
      const key = strongsKey(match[4])
      const english = match[5]!.replace(/\s+/g, ' ').trim()
      if (!english) continue
      const words = verses.get(code) ?? []
      const same = words.find(([k]) => k === key)
      if (same) {
        if (!same[1].split(', ').includes(english)) same[1] = `${same[1]}, ${english}`
      } else {
        words.push([key, english])
      }
      verses.set(code, words)
    }
  }
  return verses
}
