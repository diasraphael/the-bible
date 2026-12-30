import type { BookId } from '../bible/books.ts'

/**
 * Full-text search over one translation, in memory. 31,000 verses are few enough to scan on
 * every keystroke (a few milliseconds), so there is no index to build, store or keep in step.
 */

export type SearchableVerse = { bookId: BookId; chapter: number; verse: number; text: string }
type Prepared = SearchableVerse & { words: string[]; lower: string }

export type PreparedTranslation = readonly Prepared[]

/**
 * Arabic, Persian and Urdu Bibles write short vowels and other marks over the letters (مَحَبّت)
 * and some write alef in several forms (ٱ, أ, إ, آ); people type the bare letters (محبت). Both
 * the verse and the query drop the marks and the stretching line (ـ) and write each alef plainly.
 */
const arabicMarks = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g
const alefForms = /[\u0622\u0623\u0625\u0671]/g
const fold = (text: string) => text.toLowerCase().replace(arabicMarks, '').replace(alefForms, '\u0627')

/**
 * Lower-case words, with apostrophes kept inside words ("LORD's" → "lord's"). Marks (\p{M}) are
 * part of words: Tamil and other Indic scripts write vowel signs as combining marks. Arabic-script
 * words lose their vowel marks (see `fold`).
 */
export function wordsOf(text: string): string[] {
  return fold(text).match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu) ?? []
}

/** Split once per translation, so each search only compares words. Verses stay in Bible order. */
export function prepare(verses: readonly SearchableVerse[]): PreparedTranslation {
  return verses.map((verse) => ({ ...verse, words: wordsOf(verse.text), lower: verse.text.toLowerCase() }))
}

/**
 * Chinese puts no spaces between words, so a "word" above is a whole clause. A term in Chinese
 * characters is found anywhere in the verse instead of at the start of a word ("耶和华" in
 * "因为耶和华爱你").
 */
const unspaced = /\p{Script=Han}/u
const isUnspaced = (term: string) => unspaced.test(term)

function hasTerm(verse: Prepared, term: string): boolean {
  return isUnspaced(term) ? verse.lower.includes(term) : verse.words.some((word) => word.startsWith(term))
}

/** The search terms of a query, in lower case, without duplicates. */
export function termsOf(query: string): string[] {
  return [...new Set(wordsOf(query))]
}

/**
 * Verses containing every term, in Bible order. A term matches a word that starts with it, so
 * "love" finds "loved" and "loveth" but not "glove".
 */
export function searchVerses(verses: PreparedTranslation, query: string): SearchableVerse[] {
  const terms = termsOf(query)
  if (terms.length === 0) return []
  return verses.filter((verse) => terms.every((term) => hasTerm(verse, term)))
}

/**
 * Split a verse into plain and matching parts, for highlighting. Matching parts are whole
 * words that start with a term, or, for a term in Chinese characters, the term itself.
 */
export function highlightParts(text: string, terms: readonly string[]): { text: string; match: boolean }[] {
  if (terms.length === 0) return [{ text, match: false }]
  const ranges: [number, number][] = []
  for (const found of text.matchAll(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu)) {
    const word = fold(found[0])
    if (terms.some((term) => !isUnspaced(term) && word.startsWith(term))) ranges.push([found.index, found.index + found[0].length])
  }
  const lower = text.toLowerCase()
  for (const term of terms.filter(isUnspaced)) {
    for (let at = lower.indexOf(term); at !== -1; at = lower.indexOf(term, at + term.length)) ranges.push([at, at + term.length])
  }
  ranges.sort((a, b) => a[0] - b[0])
  const parts: { text: string; match: boolean }[] = []
  let last = 0
  for (const [start, end] of ranges) {
    if (end <= last) continue
    const from = Math.max(start, last)
    if (from > last) parts.push({ text: text.slice(last, from), match: false })
    if (parts.at(-1)?.match) parts.at(-1)!.text += text.slice(from, end)
    else parts.push({ text: text.slice(from, end), match: true })
    last = end
  }
  if (last < text.length) parts.push({ text: text.slice(last), match: false })
  return parts
}

/** How many matches each book has, in the order the matches come (canonical order). */
export function countByBook(matches: readonly SearchableVerse[]): { bookId: BookId; count: number }[] {
  const counts = new Map<BookId, number>()
  for (const verse of matches) counts.set(verse.bookId, (counts.get(verse.bookId) ?? 0) + 1)
  return [...counts].map(([bookId, count]) => ({ bookId, count }))
}
