import type { VerseRef } from '../../db/database'
import { verseTitle, type BookNames } from './navigation'

/** How a verse is copied and shared: “In the beginning…” Genesis 1:1 (KJV), with the book named in the translation's language. */
export function verseMessage(text: string, ref: VerseRef & { through?: number }, translation: { abbreviation: string; bookNames?: BookNames }): string {
  return `“${text}” ${verseTitle(ref, translation.bookNames)} (${translation.abbreviation})`
}

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed'

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/** The system share sheet where there is one (phones), else copy to the clipboard. */
export async function shareText(text: string): Promise<ShareResult> {
  if (!navigator.share) return (await copyText(text)) ? 'copied' : 'failed'
  try {
    await navigator.share({ text })
    return 'shared'
  } catch (error) {
    // Closing the share sheet is not an error.
    return (error as Error).name === 'AbortError' ? 'cancelled' : 'failed'
  }
}
