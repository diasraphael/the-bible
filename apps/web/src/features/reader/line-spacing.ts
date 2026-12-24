import { storedChoice } from '../../lib/stored-choice'

/** Space between lines of Bible text. */
export type LineSpacing = 'compact' | 'normal' | 'relaxed'

const spacing = storedChoice<LineSpacing>('lineSpacing', ['compact', 'normal', 'relaxed'], 'normal')
export const setLineSpacing = spacing.set
export const useLineSpacing = spacing.use

/**
 * Line height for each choice. The reader sets it as `--reading-leading` on the text, and the
 * chapter, compare rows and margin verse numbers size themselves from it.
 */
export const lineHeights: Record<LineSpacing, number> = { compact: 1.5, normal: 1.75, relaxed: 2.05 }
