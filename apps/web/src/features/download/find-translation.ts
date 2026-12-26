import type { TranslationManifest } from '../bible/types'

type Searchable = Pick<TranslationManifest, 'abbreviation' | 'name' | 'language' | 'description' | 'license'>

/**
 * Lower case, and Latin accents dropped ("Réina" finds "Reina"). Only Latin: Tamil, Hindi and
 * the other Indic scripts write vowel signs as combining marks, which are part of the word.
 */
function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/(\p{Script=Latin})[\u0300-\u036f]+/gu, '$1')
    .normalize('NFC')
}

/** The language's name in English and in itself ("Tamil", "தமிழ்"), so either finds it. */
function languageNames(code: string): string[] {
  const names: string[] = [code]
  for (const locale of ['en', code]) {
    try {
      const name = new Intl.DisplayNames([locale], { type: 'language' }).of(code)
      if (name) names.push(name)
    } catch {
      // An unknown code: the code itself still matches.
    }
  }
  return names
}

/**
 * Whether a translation matches what was typed in the list's search box: every word typed must
 * start a word of its abbreviation, name, description, language or license ("tamil 1956",
 * "cc by"). An empty search matches everything.
 */
export function matchesTranslation(entry: Searchable, query: string): boolean {
  const terms = fold(query).split(/[\s,·]+/u).filter(Boolean)
  if (terms.length === 0) return true
  const haystack = [entry.abbreviation, entry.name, entry.description ?? '', entry.license, ...languageNames(entry.language)]
  const words = haystack.flatMap((text) => fold(text).split(/[^\p{L}\p{M}\p{N}]+/u)).filter(Boolean)
  return terms.every((term) => words.some((word) => word.startsWith(term)))
}
