import type { BookId } from '../bible/books.ts'

/**
 * Full-text search over one translation, in memory. 31,000 verses are few enough to scan on
 * every keystroke (a few milliseconds), so there is no index to build, store or keep in step.
 */

export type SearchableVerse = { bookId: BookId; chapter: number; verse: number; text: string }
type Prepared = SearchableVerse & { words: string[] }

export type PreparedTranslation = readonly Prepared[]

/**
 * Lower-case words, with apostrophes kept inside words ("LORD's" → "lord's"). Marks (\p{M}) are
 * part of words: Tamil and other Indic scripts write vowel signs as combining marks.
 */
export function wordsOf(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu) ?? []
}

/** Split once per translation, so each search only compares words. Verses stay in Bible order. */
export function prepare(verses: readonly SearchableVerse[]): PreparedTranslation {
  return verses.map((verse) => ({ ...verse, words: wordsOf(verse.text) }))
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
  return verses.filter((verse) => terms.every((term) => verse.words.some((word) => word.startsWith(term))))
}

/**
 * Split a verse into plain and matching parts, for highlighting. Matching parts are whole
 * words that start with a term.
 */
export function highlightParts(text: string, terms: readonly string[]): { text: string; match: boolean }[] {
  if (terms.length === 0) return [{ text, match: false }]
  const parts: { text: string; match: boolean }[] = []
  let last = 0
  for (const found of text.matchAll(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu)) {
    const word = found[0].toLowerCase()
    if (!terms.some((term) => word.startsWith(term))) continue
    if (found.index > last) parts.push({ text: text.slice(last, found.index), match: false })
    parts.push({ text: found[0], match: true })
    last = found.index + found[0].length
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
