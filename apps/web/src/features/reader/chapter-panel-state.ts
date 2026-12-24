import { storedChoice } from '../../lib/stored-choice'

/** The reader's chapter panel on wide screens: open, or folded to its toggle. Kept across visits. */
const panel = storedChoice('chapterPanel', ['open', 'closed'] as const, 'open')
export const useChapterPanelState = panel.use
export const setChapterPanelState = panel.set
