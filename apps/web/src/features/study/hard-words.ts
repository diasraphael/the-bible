/**
 * Plain meanings of hard Bible words (data/sources/hard-words.json, written for this app): old
 * words ("hath", "wist"), church words ("propitiation") and words whose old meaning is not
 * today's ("prevent": go before). Used in English Bibles only.
 */

/** `[forms, meaning, Easton's headword]`: "begat", "became the father of". */
type Entry = [forms: string, meaning: string, dictionary?: string]

export type HardWordsData = {
  /** The Bibles in older English, where `quiet`, `senses` and `verbs` apply. */
  oldBibles: string[]
  /** Common old words: they have a meaning, but are not underlined. */
  quiet: Entry[]
  /** Hard in any English Bible. */
  words: Entry[]
  /** Hard only in older English, where they meant something else. */
  senses: Entry[]
  /** Old verb forms and their modern ones ("loveth": "loves"); quiet. */
  verbs: Record<string, string>
}

export type HardWord = {
  /** The form as listed: "begat". */
  word: string
  meaning: string
  /** Easton's headword (a dictionary key), when the dictionary has the word. */
  dictionary?: string
  /** Not underlined: common enough that marking it would fill the page with dots. */
  quiet: boolean
  /** Only in older English. */
  old: boolean
}

export type HardWordIndex = ReadonlyMap<string, HardWord>

/** Every form, lower case. A form listed twice keeps its first entry (the build refuses that). */
export function hardWordIndex(data: HardWordsData): HardWordIndex {
  const index = new Map<string, HardWord>()
  const add = (entries: Entry[], quiet: boolean, old: boolean) => {
    for (const [forms, meaning, dictionary] of entries) {
      for (const word of forms.split(', ')) {
        if (!index.has(word)) index.set(word, { word, meaning, ...(dictionary ? { dictionary } : {}), quiet, old })
      }
    }
  }
  add(data.words, false, false)
  add(data.senses, false, true)
  add(data.quiet, true, true)
  add(
    Object.entries(data.verbs).map(([form, modern]) => [form, modern]),
    true,
    true,
  )
  return index
}

/** The word's form as listed: lower case, without a possessive ending ("neighbour's"). */
export function plainWord(word: string): string {
  return word.toLocaleLowerCase('en').replace(/['’]s$/, '').replace(/['’]/g, '')
}

/** A word's simple meaning, if it has one in this Bible: old senses only in older English. */
export function lookUpHardWord(index: HardWordIndex, word: string | undefined, oldEnglish: boolean): HardWord | undefined {
  if (!word) return undefined
  const found = index.get(plainWord(word))
  return found && (oldEnglish || !found.old) ? found : undefined
}

/** A run of text split into plain text and words to underline. */
export type MarkedText = (string | { word: string; hard: HardWord })[]

const wordPattern = /[A-Za-z]+(?:['’][A-Za-z]+)?/g

/** Text with the words to underline taken out (not the quiet ones). */
export function markHardWords(text: string, index: HardWordIndex, oldEnglish: boolean): MarkedText {
  const out: MarkedText = []
  let last = 0
  for (const match of text.matchAll(wordPattern)) {
    const hard = lookUpHardWord(index, match[0], oldEnglish)
    if (!hard || hard.quiet) continue
    if (match.index > last) out.push(text.slice(last, match.index))
    out.push({ word: match[0], hard })
    last = match.index + match[0].length
  }
  if (last === 0) return [text]
  if (last < text.length) out.push(text.slice(last))
  return out
}
