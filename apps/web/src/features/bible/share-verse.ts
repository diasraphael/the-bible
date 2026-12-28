import type { VerseRef } from '../../db/database'
import { verseTitle, type BookNames } from './navigation'

/** How a verse is copied and shared: “In the beginning…” Genesis 1:1 (KJV), with the book named in the translation's language. */
export function verseMessage(text: string, ref: VerseRef & { through?: number }, translation: { abbreviation: string; bookNames?: BookNames }): string {
  return quoteMessage(text, verseTitle(ref, translation.bookNames), translation.abbreviation)
}

/** “text” Reference (ABBR), for a reference already written out ("Genesis 5:1–3, 5"). */
export function quoteMessage(text: string, reference: string, abbreviation: string): string {
  return `“${text}” ${reference} (${abbreviation})`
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

/** Whether the system share sheet takes image files here (phones, and some desktop browsers). */
export function canShareFiles(): boolean {
  try {
    const probe = new File([new Uint8Array()], 'verse.png', { type: 'image/png' })
    return Boolean(navigator.canShare?.({ files: [probe] }))
  } catch {
    return false
  }
}

/** Shares an image file through the system share sheet. */
export async function shareFile(file: File): Promise<ShareResult> {
  try {
    await navigator.share({ files: [file] })
    return 'shared'
  } catch (error) {
    return (error as Error).name === 'AbortError' ? 'cancelled' : 'failed'
  }
}

/** Saves a file to the device's downloads. */
export function saveFile(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
