/** How a dictionary headword is looked up: "Mercy-seat" and "MERCY SEAT" both become "mercy seat". */
export function dictionaryKey(word: string): string {
  return word
    .toLocaleLowerCase('en')
    .replace(/[-‐–]/g, ' ')
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}
