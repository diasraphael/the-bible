import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Block } from '../bible/types'
import { hardWordIndex } from '../study/hard-words'
import { HardWordsContext } from '../study/hard-words-context'
import { ChapterText } from './chapter-text'
import type { VerseMarks } from './verse-select'

const psalm: Block[] = [
  { k: 'q1', c: [{ v: 1 }, 'The LORD is my shepherd;'] },
  { k: 'q2', c: ['I shall not want.'] },
  { k: 'q1', c: [{ v: 2 }, 'He maketh me to lie down'] },
]

const render = (marks?: Map<number, VerseMarks>, selected?: number) =>
  renderToStaticMarkup(<ChapterText blocks={psalm} marks={marks} selected={selected === undefined ? undefined : [selected]} />)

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

  it('marks words with a simple meaning in verse text, in italics and words of Jesus too, but not quiet words or headings', () => {
    const index = hardWordIndex({
      oldBibles: ['kjv'],
      quiet: [['thou', 'you']],
      words: [['begat', 'became the father of'], ['raiment', 'clothing'], ['verily', 'truly']],
      senses: [],
      verbs: { maketh: 'makes' },
    })
    const blocks: Block[] = [
      { k: 's', c: ['Who begat whom'] },
      { k: 'p', c: [{ v: 1 }, 'Abraham begat Isaac; thou ', { t: 'raiment', i: 1 }, ' ', { t: 'Verily I say', wj: 1 }, ', he maketh it.'] },
    ]
    const html = renderToStaticMarkup(
      <HardWordsContext value={{ index, oldEnglish: true }}>
        <ChapterText blocks={blocks} />
      </HardWordsContext>,
    )
    expect(html.match(/<span data-hard="">[^<]*<\/span>/g)).toEqual([
      '<span data-hard="">begat</span>',
      '<span data-hard="">raiment</span>',
      '<span data-hard="">Verily</span>',
    ])
    expect(html).toContain('<h2 class="mt-[1.5em] mb-[0.5em] text-[0.85em] font-semibold tracking-wide text-label first:mt-0">Who begat whom</h2>')
    expect(html).toContain('<em><span data-hard="">raiment</span></em>')
  })
})

describe('a combined verse', () => {
  it('shows its range once, with a link target for each number it covers', () => {
    const html = renderToStaticMarkup(<ChapterText blocks={[{ k: 'p', c: [{ v: 3, to: 5 }, 'Seth lived.', { v: 4 }, { v: 5 }, { v: 6 }, 'Enosh.'] }]} />)
    expect(html).toContain('aria-label="Verses 3–5"')
    expect(html).toContain('>3–5</button>')
    expect(html).toContain('id="v4"')
    expect(html).toContain('id="v5"')
    expect(html).not.toContain('aria-label="Verse 4"')
    expect(html).toContain('aria-label="Verse 6"')
  })
})
