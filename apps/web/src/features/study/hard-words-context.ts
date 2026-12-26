import { createContext } from 'react'
import type { HardWordIndex } from './hard-words'

/** What the chapter text needs to mark words with a simple meaning: none outside English Bibles. */
export type HardWordsMarker = { index: HardWordIndex; oldEnglish: boolean }

export const HardWordsContext = createContext<HardWordsMarker | null>(null)
