import { storedChoice } from '../../lib/stored-choice'

/** Typeface for Bible text: a serif made for reading (Literata), or the app's sans (DM Sans). */
export type ReadingFont = 'serif' | 'sans'

const font = storedChoice<ReadingFont>('readingFont', ['serif', 'sans'], 'serif')
export const setReadingFont = font.set
export const useReadingFont = font.use

/** Class for an element that shows Bible text. */
export function useReadingFontClass(): string {
  return useReadingFont() === 'serif' ? 'font-reading' : 'font-sans'
}
