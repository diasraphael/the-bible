import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { dictionaryKey } from '../src/features/study/dictionary-key.ts'
import { readZld, toDictionaryEntry } from './easton.ts'

describe('toDictionaryEntry', () => {
  it('keeps the title and paragraphs as plain text, references as their words', () => {
    const tei =
      '<entryFree n="Abba">\n<title>Abba</title>\n<p>Found in <ref osisRef="Bible:Mark.14.36">Mark 14:36</ref>; it means “father.”</p>\n<p>(See <ref target="Easton:FATHER">FATHER</ref> &amp; <foreign xml:lang="he">ab</foreign>.)</p>\n</entryFree>'
    expect(toDictionaryEntry(tei)).toEqual(['Abba', ['Found in Mark 14:36; it means “father.”', '(See FATHER & ab.)']])
  })
})

describe('dictionaryKey', () => {
  it('looks up headwords whatever their case, hyphens and marks', () => {
    expect(dictionaryKey('MERCY-SEAT')).toBe('mercy seat')
    expect(dictionaryKey('Mercy seat')).toBe('mercy seat')
    expect(dictionaryKey('HAIL!')).toBe('hail')
  })
})

describe('readZld', () => {
  it('reads every entry of the Easton module', () => {
    const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../../data/sources/easton/easton')
    const [idx, dat, zdx, zdt] = ['idx', 'dat', 'zdx', 'zdt'].map((ext) => readFileSync(`${base}.${ext}`))
    const entries = readZld({ idx: idx!, dat: dat!, zdx: zdx!, zdt: zdt! })
    expect(entries).toHaveLength(3963)
    const [title, paragraphs] = toDictionaryEntry(entries.find(([key]) => key === 'PROPITIATION')![1])
    expect(title).toBe('Propitiation')
    expect(paragraphs[0]).toMatch(/^That by which God is rendered propitious/)
  })
})
