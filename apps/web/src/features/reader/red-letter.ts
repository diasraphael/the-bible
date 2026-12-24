import { storedChoice } from '../../lib/stored-choice'

/** Words of Jesus in the brand accent ("red letter": maroon in light, gold in dark), or in the normal text color (the default). */
export type RedLetter = 'off' | 'on'

const redLetter = storedChoice<RedLetter>('redLetter', ['off', 'on'], 'off')
export const setRedLetter = redLetter.set
export const useRedLetter = redLetter.use

/** Class for the reader text: colors the runs ChapterText marks `data-wj`. */
export function redLetterClass(value: RedLetter): string {
  return value === 'on' ? '[&_[data-wj]]:text-wj' : ''
}
