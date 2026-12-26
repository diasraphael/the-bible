import { describe, expect, it } from 'vitest'
import { coverColour, coverColours } from './cover-colour.ts'

describe('coverColour', () => {
  it('gives Bibles in one language different colours', () => {
    for (const pair of [['tamirv', 'tamtcv'], ['hinirv', 'hincv'], ['telirv', 'telcv']]) {
      expect(coverColour(pair[0]!)).not.toBe(coverColour(pair[1]!))
    }
    expect(new Set(['malirv', 'malsv', 'malcv'].map(coverColour)).size).toBe(3)
  })

  it('gives a Bible added later one of the cloth colours, the same each time', () => {
    expect(coverColours).toContain(coverColour('newbible'))
    expect(coverColour('newbible')).toBe(coverColour('newbible'))
  })
})
