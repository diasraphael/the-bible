import { listTranslations } from '../../db/bible-store'
import type { TranslationRecord } from '../../db/database'
import { getLastReadingProgress } from '../../db/user-store'

/** The translation the user reads (the last one opened), else the first one on the device. */
export async function getReadingTranslation(): Promise<TranslationRecord | undefined> {
  const [progress, installed] = await Promise.all([getLastReadingProgress(), listTranslations()])
  return installed.find((t) => t.id === progress?.translationId) ?? installed[0]
}
