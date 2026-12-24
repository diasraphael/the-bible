import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/database.ts'
import type { BookNames } from './navigation.ts'

/** The book names of a downloaded translation not in English, or undefined for English ones. */
export function useBookNames(translationId: string | undefined): BookNames | undefined {
  return useLiveQuery(
    async () => (translationId ? (await db.translations.get(translationId))?.bookNames : undefined),
    [translationId],
  )
}
