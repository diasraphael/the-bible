import { storedChoice } from '../../lib/stored-choice'

/**
 * A faint dotted line under words that have a simple meaning (on by default). Off only hides
 * the line: tapping such a word still shows its meaning.
 */
export type WordMarks = 'on' | 'off'

const wordMarks = storedChoice<WordMarks>('wordMarks', ['on', 'off'], 'on')
export const setWordMarks = wordMarks.set
export const useWordMarks = wordMarks.use

/** Class for the reader text: shows the line under the words ChapterText marks `data-hard`. */
export function wordMarksClass(value: WordMarks): string {
  return value === 'on' ? 'word-marks' : ''
}
