import { storedChoice } from '../../lib/stored-choice'

/** How the reader lays out a chapter: the translation's paragraphs and poetry lines, or one verse per line. */
export type VerseLayout = 'paragraphs' | 'verses'

const layout = storedChoice<VerseLayout>('verseLayout', ['paragraphs', 'verses'], 'paragraphs')
export const setVerseLayout = layout.set
export const useVerseLayout = layout.use
