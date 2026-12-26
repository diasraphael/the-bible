/**
 * Which of a verse's original words a tapped English word belongs to, by the KJV's English for
 * each ("loved" → ἀγαπάω). Works in the KJV, and often in the other English Bibles, which share
 * most of its words; never in other languages, whose words are not the KJV's.
 */
export function matchTappedWord(words: readonly { english: string }[], tapped: string | undefined): number {
  if (!tapped) return -1
  const plain = (word: string) => word.toLocaleLowerCase('en').replace(/['’]s$/, '')
  const target = plain(tapped)
  return words.findIndex(({ english }) => english.split(/[\s,]+/).some((word) => plain(word) === target))
}
