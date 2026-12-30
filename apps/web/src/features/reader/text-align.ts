import { storedChoice } from '../../lib/stored-choice'

/** Alignment of Bible text: ragged right, or justified with hyphenation (as e-readers do). */
export type TextAlign = 'left' | 'justify'

const align = storedChoice<TextAlign>('textAlign', ['left', 'justify'], 'left')
export const setTextAlign = align.set
export const useTextAlign = align.use

/**
 * Classes for the reader text. Justified text hyphenates, so phone-width lines do not open wide
 * gaps between words; this needs the page's `lang` (en, set in index.html).
 */
export function textAlignClasses(value: TextAlign): string {
  return value === 'justify' ? 'text-justify hyphens-auto' : 'text-start'
}
