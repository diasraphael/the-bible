import { storedChoice } from '../../lib/stored-choice'

/** A light line under each verse in the verse-by-verse layout. Off by default. */
export type VerseLines = 'off' | 'on'

const lines = storedChoice<VerseLines>('verseLines', ['off', 'on'], 'off')
export const setVerseLines = lines.set
export const useVerseLines = lines.use
