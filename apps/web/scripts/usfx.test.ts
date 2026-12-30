import { describe, expect, it } from 'vitest'
import { versesOf } from '../src/features/bible/verses.ts'
import { parseUsfx } from './usfx.ts'

const wrap = (body: string) => `<usfx><book id="PSA">${body}</book><book id="TOB"><c id="1" /><p style="p"><v id="1" />Skipped.<ve /></p></book></usfx>`

describe('parseUsfx', () => {
  const xml = wrap(`
    <id id="PSA">Psalms</id>
    <p style="mt1">Psalms</p>
    <c id="23" />
    <d style="d">A <w s="H4210">Psalm</w> of David.</d>
    <q style="q1"><v id="1" bcv="PSA.23.1" />The
      <nd><w>LORD</w></nd>
      <add>is</add> my
      <w>shepherd</w>; I shall not
      <w>want</w>.<f caller="+"><fr>23.1</fr><ft>footnote text</ft></f>
      <ve />
    </q>
    <q style="q2"><v id="2" bcv="PSA.23.2" />He maketh me, <qs>Selah.</qs>
      <ve />
    </q>
    <b style="b" />
    <p style="p"><v id="3" />He said, <wj>Follow <add>me</add>.</wj><ve /></p>
  `)

  const { books, problems } = parseUsfx(xml)
  const chapter = books.get('PSA')![0]!

  it('keeps only canonical books and reports no problems', () => {
    expect([...books.keys()]).toEqual(['PSA'])
    expect(problems).toEqual([])
  })

  it('drops titles, footnotes and Strong numbers', () => {
    expect(chapter.n).toBe(23)
    expect(JSON.stringify(chapter)).not.toMatch(/footnote|Psalms|H4210/)
  })

  it('keeps block kinds, including superscription, poetry levels and stanza breaks', () => {
    expect(chapter.blocks.map((b) => b.k)).toEqual(['d', 'q1', 'q2', 'b', 'p'])
    expect(chapter.blocks[0]!.c).toEqual(['A Psalm of David.'])
  })

  it('marks verse starts and italics, and normalizes whitespace', () => {
    expect(chapter.blocks[1]!.c).toEqual([
      { v: 1 },
      'The LORD ',
      { t: 'is', i: 1 },
      ' my shepherd; I shall not want.',
    ])
  })

  it('combines words of Jesus and italics', () => {
    expect(chapter.blocks[4]!.c).toEqual([
      { v: 3 },
      'He said, ',
      { t: 'Follow ', wj: 1 },
      { t: 'me', i: 1, wj: 1 },
      { t: '.', wj: 1 },
    ])
  })

  it('flattens to plain verses', () => {
    expect(versesOf(chapter)).toEqual([
      { n: 1, text: 'The LORD is my shepherd; I shall not want.' },
      { n: 2, text: 'He maketh me, Selah.' },
      { n: 3, text: 'He said, Follow me.' },
    ])
  })

  it('drops the KJV paragraph marks', () => {
    const result = parseUsfx(wrap('<c id="1" /><p style="p"><v id="1" />¶ For God so loved the world.<ve /></p>'))
    expect(result.books.get('PSA')![0]!.blocks[0]!.c).toEqual([{ v: 1 }, 'For God so loved the world.'])
  })

  it('refuses unknown elements instead of losing text', () => {
    expect(() => parseUsfx(wrap('<c id="1" /><p style="p"><zzz>x</zzz></p>'))).toThrow(/unknown element/)
  })

  it('reports scripture text that is outside a verse', () => {
    const result = parseUsfx(wrap('<c id="1" /><p style="p">Orphan text<v id="1" />Fine.<ve /></p>'))
    expect(result.problems[0]).toMatch(/outside a verse/)
  })

  it('keeps a combined verse under its first number, marked with its last, the rest following as empty verses', () => {
    const result = parseUsfx(wrap('<c id="1" /><p style="p"><v id="1-2" />Both.<ve /><v id="3" />Three.<ve /></p>'))
    expect(result.books.get('PSA')![0]!.blocks[0]!.c).toEqual([{ v: 1, to: 2 }, 'Both.', { v: 2 }, { v: 3 }, 'Three.'])
  })

  it('reads embedded poetry as poetry lines that carry on their verse (Tamil TCV)', () => {
    const result = parseUsfx(
      wrap(
        '<c id="1" /><p style="p"><v id="1" />He said:<ve /></p><p style="qm1"><v id="2" />First line,<ve /></p>' +
          '<p style="qm2">second line.</p><p style="pr"><v id="3" />Signed.<ve /></p>',
      ),
    )
    expect(result.problems).toEqual([])
    const blocks = result.books.get('PSA')![0]!.blocks
    expect(blocks.map((block) => block.k)).toEqual(['p', 'q1', 'q2', 'p'])
    expect(blocks[2]!.c).toEqual(['second line.'])
  })

  it('refuses verse ids it does not understand', () => {
    expect(() => parseUsfx(wrap('<c id="1" /><p style="p"><v id="1a" />Text<ve /></p>'))).toThrow(/unusual verse id/)
  })

  it('makes a line that is only a keyword a speaker label (Song of Songs, Tamil IRV)', () => {
    const result = parseUsfx(wrap('<c id="1" /><p style="p"><v id="1" />One.<ve /></p><p style="p"><k>Bride</k></p><p style="p"><v id="2" />Two.<ve /></p>'))
    expect(result.books.get('PSA')![0]!.blocks.map((block) => block.k)).toEqual(['p', 'sp', 'p'])
  })

  it('ends a speaker label where a verse starts on the same line', () => {
    const result = parseUsfx(wrap('<c id="1" /><p style="p"><v id="1" />One.<ve /></p><p style="p"><k>Bride</k><v id="2" />Two.<ve /></p>'))
    const blocks = result.books.get('PSA')![0]!.blocks
    expect(blocks.map((block) => [block.k, block.c])).toEqual([['p', [{ v: 1 }, 'One.']], ['sp', ['Bride']], ['p', [{ v: 2 }, 'Two.']]])
  })

  const blocksOf = (body: string) => {
    const result = parseUsfx(wrap(`<c id="1" />${body}`))
    expect(result.problems).toEqual([])
    return result.books.get('PSA')![0]!.blocks
  }

  it('keeps a skipped verse number as an empty verse (BSB leaves out Matthew 17:21)', () => {
    const blocks = blocksOf('<p style="m"><v id="1" />One.<ve /><v id="3" />Three.<ve /></p>')
    expect(blocks[0]!.c).toEqual([{ v: 1 }, 'One.', { v: 2 }, { v: 3 }, 'Three.'])
  })

  it('turns a title-style block that starts a verse into a paragraph (BSB Zechariah 12:1)', () => {
    expect(blocksOf('<d style="d"><v id="1" />The burden of the word.<ve /></d>')[0]!.k).toBe('p')
  })

  it('reads blocks without a style as paragraphs and first-level poetry (Darby)', () => {
    const blocks = blocksOf('<p><v id="1" />Prose.<ve /></p><q><v id="2" />Poetry.<ve /></q>')
    expect(blocks.map((block) => block.k)).toEqual(['p', 'q1'])
  })

  it('keeps acrostic letters as superscriptions and drops parallel-passage references', () => {
    const blocks = blocksOf('<p style="qa">Aleph</p><p style="r">(Mark 1:1-8)</p><p style="qc">א ALEPH.</p><q style="q1"><v id="1" />Blessed.<ve /></q>')
    expect(blocks.map((block) => block.k)).toEqual(['d', 'd', 'q1'])
    expect(JSON.stringify(blocks)).not.toMatch(/Mark 1/)
  })

  it('reads it as italic and keeps the text of bold and small caps', () => {
    const blocks = blocksOf('<p style="p"><v id="1" /><bd>Holy</bd> <sc>Lord</sc>, <it>selah</it>.<ve /></p>')
    expect(blocks[0]!.c).toEqual([{ v: 1 }, 'Holy Lord, ', { t: 'selah', i: 1 }, '.'])
  })

  it('makes each table row a list line, its cells joined (census lists, Hindi and Malayalam CV)', () => {
    const blocks = blocksOf(
      '<p style="li4"><v id="1" />These are the kings:<ve /></p><table><tr><tc level="1"><ve /><v id="2" />King of Jericho\n</tc>' +
        '<tc level="2">one\n</tc></tr><tr><th level="1">King of Ai</th><tc level="2">one</tc></tr></table>',
    )
    expect(blocks.map((block) => [block.k, block.c])).toEqual([
      ['li', [{ v: 1 }, 'These are the kings:']],
      ['li', [{ v: 2 }, 'King of Jericho — one']],
      ['li', ['King of Ai — one']],
    ])
  })

  it('keeps a list or letter opening after a verse in that verse (Telugu CV)', () => {
    const blocks = blocksOf(
      '<p style="po"><v id="1" />To the church,<ve /></p><p style="po">Paul writes:</p>' +
        '<p style="lh">The sons were:</p><p style="li1"><v id="2" />Reuben.<ve /></p><p style="lf">These were the sons.</p>',
    )
    expect(blocks.map((block) => block.k)).toEqual(['p', 'p', 'p', 'li', 'p'])
    expect(blocks[1]!.c).toEqual(['Paul writes:'])
  })

  it('drops the Hindi IRV bracketed cross references, keeps litany text, and reads a psalm\'s closing note as a title', () => {
    const blocks = blocksOf(
      '<p style="p"><v id="1" />In the beginning.<bdit>(Heb. 1:10)</bdit><ve /></p><p style="li1"><v id="2" />King <char style="litl">one</char><ve /></p>' +
        '<qd style="qd">For the director of music.</qd>',
    )
    expect(blocks.map((block) => [block.k, block.c])).toEqual([
      ['p', [{ v: 1 }, 'In the beginning.']],
      ['li', [{ v: 2 }, 'King one']],
      ['d', ['For the director of music.']],
    ])
  })

  it('keeps proper names and table line-break hints, and drops footnote separators and editors\' notes; a response line stays in its verse (Biblica CVs)', () => {
    const blocks = blocksOf(
      '<p style="p"><v id="1" />God planted a garden in <pn>Eden</pn>.<ve /></p>' +
        '<p style="p"><v id="2" />Joseph, <optionalLineBreak /> his sons<f caller="+"><ft>a</ft></f><fm>,</fm><f caller="+"><ft>b</ft></f>.<ve /></p>' +
        '<p sfm="iex" style="iex">[Some early manuscripts do not have verse 3.]</p>' +
        '<p style="pm"><v id="3" />Cursed is anyone who moves a boundary stone.<ve /></p><p style="pmr">Then all the people shall say, “Amen!”</p>',
    )
    expect(blocks.map((block) => [block.k, block.c])).toEqual([
      ['p', [{ v: 1 }, 'God planted a garden in Eden.']],
      ['p', [{ v: 2 }, 'Joseph, his sons.']],
      ['p', [{ v: 3 }, 'Cursed is anyone who moves a boundary stone.']],
      ['p', ['Then all the people shall say, “Amen!”']],
    ])
  })

  it('numbers every verse of a combined verse that ends the chapter, and reads ranges with direction marks (Persian and Urdu CVs)', () => {
    const result = parseUsfx(
      wrap('<c id="1" /><p style="p"><v id="1" />One.<ve /><v id="2\u200f-4" />Two to four.<ve /></p><c id="2" /><p style="p"><v id="1" />Next.<ve /></p>'),
    )
    const [first, second] = result.books.get('PSA')!
    expect(first!.blocks[0]!.c).toEqual([{ v: 1 }, 'One.', { v: 2, to: 4 }, 'Two to four.', { v: 3 }, { v: 4 }])
    expect(second!.blocks[0]!.c).toEqual([{ v: 1 }, 'Next.'])
  })

  it('drops inline cross references (Arabic NAV)', () => {
    expect(blocksOf('<q style="q1"><v id="1" />Blessed is the one <rq>(Jer 17:8)</rq>who delights.<ve /></q>')[0]!.c).toEqual([{ v: 1 }, 'Blessed is the one who delights.'])
  })
})
