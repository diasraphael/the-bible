import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Block } from '../bible/types'
import { ChapterText } from './chapter-text'
import type { VerseMarks } from './verse-select'

const psalm: Block[] = [
  { k: 'q1', c: [{ v: 1 }, 'The LORD is my shepherd;'] },
  { k: 'q2', c: ['I shall not want.'] },
  { k: 'q1', c: [{ v: 2 }, 'He maketh me to lie down'] },
]

const render = (marks?: Map<number, VerseMarks>, selected?: number) =>
  renderToStaticMarkup(<ChapterText blocks={psalm} marks={marks} selected={selected} />)

describe('ChapterText', () => {
  it('keeps verse anchors and makes each verse number a button', () => {
    const html = render()
    expect(html).toContain('<sup id="v1"')
    expect(html).toContain('<sup id="v2"')
    expect(html).toMatch(/<button[^>]*data-verse="1"[^>]*aria-label="Verse 1"/)
  })

  it('highlights every line of a verse that runs over several lines', () => {
    const html = render(new Map([[1, { highlight: 'green' }]]))
    const verse1 = html.match(/<span data-verse="1" class="[^"]*"/g) ?? []
    expect(verse1).toHaveLength(2)
    for (const span of verse1) expect(span).toContain('bg-hl-green')
    expect(html).not.toMatch(/data-verse="2" class="[^"]*bg-hl/)
  })

  it('marks the selected verse, bookmarks and notes', () => {
    const html = render(new Map([[2, { bookmarked: true, note: true }]]), 2)
    expect(html).toMatch(/data-verse="2" aria-label="Verse 2" aria-pressed="true"/)
    expect(html).toContain('aria-label="Saved"')
    expect(html).toContain('aria-label="Has a note"')
  })
})
