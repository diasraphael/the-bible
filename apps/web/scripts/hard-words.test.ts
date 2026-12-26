import { describe, expect, it } from 'vitest'
import { checkHardWords } from './hard-words.ts'

const words = new Map([
  ['kjv', new Set(['begat', 'hath', 'prevent', 'loveth'])],
  ['web', new Set(['became', 'begat'])],
])

describe('checkHardWords', () => {
  it('passes a list whose every word is in the Bibles it applies to', () => {
    const problems = checkHardWords(
      { oldBibles: ['kjv'], quiet: [['hath', 'has']], words: [['begat', 'was the father of', 'begat']], senses: [['prevent', 'go before']], verbs: { loveth: 'loves' } },
      words,
      new Set(['begat']),
    )
    expect(problems).toEqual([])
  })

  it('reports a missing word, an old sense only in a modern Bible, a form listed twice and an unknown article', () => {
    const problems = checkHardWords(
      { oldBibles: ['kjv', 'tamirv'], quiet: [], words: [['begat, wist', 'knew', 'wist']], senses: [['became', 'came to be']], verbs: { begat: 'x' } },
      words,
      new Set(),
    )
    expect(problems).toEqual([
      'old Bible tamirv is not an English translation here',
      'words: "begat, wist" links to "wist", not in the dictionary',
      'words: "wist" is in none of kjv, web',
      'senses: "became" is in none of kjv',
      'verbs: "begat" is listed twice',
    ])
  })
})
