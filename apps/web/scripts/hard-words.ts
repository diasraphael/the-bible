import type { HardWordsData } from '../src/features/study/hard-words.ts'

/**
 * Problems with the hard-words list: a form listed twice, a form no Bible it applies to uses
 * (a typo, or a word that is not there), an old Bible that is not an English translation, or an
 * Easton's headword the dictionary does not have.
 */
export function checkHardWords(
  data: HardWordsData,
  /** Each English Bible's words, lower case. */
  words: ReadonlyMap<string, ReadonlySet<string>>,
  dictionary: ReadonlySet<string>,
): string[] {
  const problems: string[] = []
  for (const id of data.oldBibles) if (!words.has(id)) problems.push(`old Bible ${id} is not an English translation here`)
  const old = data.oldBibles.filter((id) => words.has(id))
  const all = [...words.keys()]
  const seen = new Set<string>()
  const check = (forms: string[], bibles: string[], group: string) => {
    for (const form of forms) {
      if (form !== form.toLocaleLowerCase('en') || !/^[a-z]+$/.test(form)) problems.push(`${group}: "${form}" is not one lower-case word`)
      if (seen.has(form)) problems.push(`${group}: "${form}" is listed twice`)
      seen.add(form)
      if (!bibles.some((id) => words.get(id)!.has(form))) problems.push(`${group}: "${form}" is in none of ${bibles.join(', ')}`)
    }
  }
  const entries = (group: 'quiet' | 'words' | 'senses', bibles: string[]) => {
    for (const [forms, meaning, headword] of data[group]) {
      if (!meaning.trim()) problems.push(`${group}: "${forms}" has no meaning`)
      if (headword && !dictionary.has(headword)) problems.push(`${group}: "${forms}" links to "${headword}", not in the dictionary`)
      check(forms.split(', '), bibles, group)
    }
  }
  entries('words', all)
  entries('senses', old)
  entries('quiet', old)
  check(Object.keys(data.verbs), old, 'verbs')
  return problems
}
