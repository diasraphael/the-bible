import { describe, expect, it } from 'vitest'
import { fitText, imageCredit, leading, wrapText, type Measure } from './verse-image'

/** Every character is half the font size wide. */
const measure: Measure = (text, size) => text.length * size * 0.5

describe('wrapText', () => {
  it('breaks at spaces, keeping lines within the width', () => {
    // 10 px per character at size 20: 100 px holds 10 characters.
    expect(wrapText('For God so loved the world', 20, 100, measure)).toEqual(['For God so', 'loved the', 'world'])
  })

  it('gives a word wider than a line a line of its own', () => {
    expect(wrapText('a unbreakablelongword b', 20, 100, measure)).toEqual(['a', 'unbreakablelongword', 'b'])
  })
})

describe('fitText', () => {
  const box = { width: 400, height: 300 }

  it('uses the largest size that fits', () => {
    const { size, lines } = fitText('Jesus wept.', box, { max: 64, min: 28 }, measure)
    expect(size).toBe(64)
    expect(lines).toEqual(['Jesus wept.'])
  })

  it('shrinks a long verse until it fits', () => {
    const text = 'word '.repeat(60).trim()
    const { size, lines } = fitText(text, box, { max: 64, min: 20 }, measure)
    expect(size).toBeLessThan(64)
    expect(lines.length * size * leading).toBeLessThanOrEqual(box.height)
    expect(lines.join(' ')).toBe(text)
  })

  it('ends with an ellipsis when even the smallest size does not fit', () => {
    const { size, lines } = fitText('word '.repeat(500).trim(), box, { max: 64, min: 28 }, measure)
    expect(size).toBe(28)
    expect(lines.length * size * leading).toBeLessThanOrEqual(box.height)
    expect(lines.at(-1)).toMatch(/…$/)
  })
})

describe('imageCredit', () => {
  it('names the translation, its copyright holder and license', () => {
    expect(
      imageCredit({
        name: 'Hindi Indian Revised Version',
        attribution: 'इंडियन रिवाइज्ड वर्जन (IRV) हिंदी. © 2017, 2018, 2019 Bridge Connectivity Solutions, CC BY-SA 4.0, from eBible.org. Footnotes left out.',
      }),
    ).toBe('Hindi Indian Revised Version · © Bridge Connectivity Solutions · CC BY-SA 4.0')
    expect(imageCredit({ name: 'Tamil Contemporary Version', attribution: 'X. © 2005, 2020, 2022 Biblica, Inc., CC BY-SA 4.0. The original…' })).toBe(
      'Tamil Contemporary Version · © Biblica, Inc. · CC BY-SA 4.0',
    )
  })

  it('needs no credit for public-domain text', () => {
    expect(imageCredit({ name: 'King James Version' })).toBeUndefined()
  })
})
