/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { hardWordIndex, lookUpHardWord, markHardWords, type HardWordsData } from './hard-words'

const data: HardWordsData = {
  oldBibles: ['kjv'],
  quiet: [['thou', 'you (one person)']],
  words: [
    ['begat', 'became the father of'],
    ['beget', 'become the father of'],
    ['begotten', 'fathered; born'],
    ['propitiation', 'a sacrifice that turns away God’s anger', 'propitiation'],
    ['neighbour, neighbours', 'someone living nearby'],
  ],
  senses: [['prevent, prevented', 'go before']],
  verbs: { loveth: 'loves' },
}
const index = hardWordIndex(data)

describe('lookUpHardWord', () => {
  it('finds each form of a word, whatever its case', () => {
    expect(lookUpHardWord(index, 'Begat', false)?.meaning).toBe('became the father of')
    expect(lookUpHardWord(index, 'begotten', false)?.meaning).toBe('fathered; born')
    expect(lookUpHardWord(index, 'beget', false)?.meaning).toBe('become the father of')
    expect(lookUpHardWord(index, 'neighbours', false)?.word).toBe('neighbours')
  })

  it('finds a possessive by its word', () => {
    expect(lookUpHardWord(index, 'neighbour’s', false)?.word).toBe('neighbour')
    expect(lookUpHardWord(index, "neighbour's", false)?.word).toBe('neighbour')
  })

  it('keeps old senses, old words and verb forms to Bibles in older English', () => {
    expect(lookUpHardWord(index, 'prevent', true)?.meaning).toBe('go before')
    expect(lookUpHardWord(index, 'prevent', false)).toBeUndefined()
    expect(lookUpHardWord(index, 'thou', false)).toBeUndefined()
    expect(lookUpHardWord(index, 'loveth', true)).toMatchObject({ meaning: 'loves', quiet: true })
  })

  it('links a word to its dictionary article', () => {
    expect(lookUpHardWord(index, 'propitiation', false)?.dictionary).toBe('propitiation')
    expect(lookUpHardWord(index, 'begat', false)?.dictionary).toBeUndefined()
  })

  it('finds nothing for other words, or no word', () => {
    expect(lookUpHardWord(index, 'loved', true)).toBeUndefined()
    expect(lookUpHardWord(index, undefined, true)).toBeUndefined()
  })
})

describe('markHardWords', () => {
  it('takes out the words to underline, but not the quiet ones', () => {
    const marked = markHardWords('And thou begat Seth; his neighbour’s house.', index, true)
    expect(marked.map((part) => (typeof part === 'string' ? part : `[${part.word}]`)).join('')).toBe(
      'And thou [begat] Seth; his [neighbour’s] house.',
    )
  })

  it('leaves text without hard words as it is', () => {
    expect(markHardWords('For God so loved the world', index, true)).toEqual(['For God so loved the world'])
  })

  it('does not mark old senses in a modern Bible', () => {
    expect(markHardWords('They prevented me', index, false)).toEqual(['They prevented me'])
    expect(markHardWords('They prevented me', index, true)).toHaveLength(3)
  })
})

describe('the list', () => {
  const list: HardWordsData = JSON.parse(readFileSync(new URL('../../../../../data/sources/hard-words.json', import.meta.url), 'utf8'))
  const real = hardWordIndex(list)

  it('has the old words of the KJV, with the forms of each', () => {
    for (const word of ['begat', 'begotten', 'hath', 'doth', 'saith', 'verily', 'wist', 'shew', 'shewed', 'propitiation', 'loveth', 'knowest']) {
      expect(lookUpHardWord(real, word, true), word).toBeDefined()
    }
    expect(lookUpHardWord(real, 'loveth', true)?.meaning).toBe('loves')
    expect(lookUpHardWord(real, 'knowest', true)?.meaning).toBe('(you) know')
  })

  it('has a meaning for every entry, and each form once', () => {
    const forms = [...list.quiet, ...list.words, ...list.senses].flatMap(([forms, meaning]) => {
      expect(meaning.trim(), forms).not.toBe('')
      return forms.split(', ')
    })
    const all = [...forms, ...Object.keys(list.verbs)]
    expect(new Set(all).size).toBe(all.length)
    expect(real.size).toBe(all.length)
  })
})
