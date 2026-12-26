import { describe, expect, it } from 'vitest'
import { wordAround } from '../reader/verse-select'
import { matchTappedWord } from './match-word'

const words = [{ english: 'For' }, { english: 'God' }, { english: 'loved' }, { english: 'only begotten' }, { english: 'should, perish' }]

describe('matchTappedWord', () => {
  it('finds the original word a tapped English word renders, ignoring case', () => {
    expect(matchTappedWord(words, 'Loved')).toBe(2)
    expect(matchTappedWord(words, 'begotten')).toBe(3)
    expect(matchTappedWord(words, 'perish')).toBe(4)
  })

  it('matches a possessive by its word ("God\'s")', () => {
    expect(matchTappedWord(words, 'God’s')).toBe(1)
  })

  it('finds nothing for a word the KJV does not use, or no word', () => {
    expect(matchTappedWord(words, 'அன்பு')).toBe(-1)
    expect(matchTappedWord(words, undefined)).toBe(-1)
  })
})

describe('wordAround', () => {
  it('takes the whole word around a caret, wherever it is in the word', () => {
    expect(wordAround('For God so loved the world', 12)).toBe('loved')
    expect(wordAround('For God so loved the world', 11)).toBe('loved')
    expect(wordAround('For God so loved the world', 16)).toBe('loved')
  })

  it('keeps apostrophes inside a word and drops punctuation around it', () => {
    expect(wordAround('the LORD’s house,', 6)).toBe('LORD’s')
    expect(wordAround('“Follow me.”', 3)).toBe('Follow')
  })

  it('reads Indic words with their vowel signs', () => {
    expect(wordAround('தேவன் உலகத்தில் அன்பு', 8)).toBe('உலகத்தில்')
  })

  it('finds nothing between words', () => {
    expect(wordAround('a , b', 2)).toBeUndefined()
  })
})
