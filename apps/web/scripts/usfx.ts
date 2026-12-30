import sax from 'sax'
import { books, type BookId } from '../src/features/bible/books.ts'
import type { Block, BlockKind, Chapter, TextRun } from '../src/features/bible/types.ts'

/**
 * Convert a USFX document (https://ebible.org/usfx.xsd) into our chapter/block model.
 *
 * Kept: paragraphs, poetry levels, list items, headings, psalm superscriptions, stanza breaks,
 * verse starts, italics (`add`, `tl`, `it`) and words of Jesus (`wj`). Bold and small caps keep their text.
 * Dropped on purpose: footnotes, cross references, Strong's numbers, book titles, the KJV's
 * ¶ paragraph marks and the non-canonical books. Unknown tags throw, so a new source can never lose text silently.
 */

const canon = new Set<string>(books.map((book) => book.id))

/** Elements whose whole content is ignored. */
/** Elements left out with their contents. `bdit` holds only bracketed cross references in the
 *  Hindi IRV ("(इब्रा. 1:10)"), set inline in bold italic; they are left out like `x`. `fm` is the
 *  comma Biblica's Hausa sets between two footnote callers, so it goes with the footnotes. `rq` is an
 *  inline cross reference ("(Matt 5:3)"), left out like `x`. */
const skipTags = new Set(['id', 'ide', 'h', 'toc', 'rem', 'cl', 'f', 'x', 'fig', 'bdit', 'fm', 'rq'])
/** Paragraph styles that are metadata, not scripture: book titles and similar, `r` / `mr`, the
 *  parallel-passage references under a heading (cross references, like `x`), book
 *  introductions (`ip`, `is`, `io`, `iot`, ...), which the reader does not show, and editors'
 *  notes between verses (`iex`: "[Many early manuscripts lack 16:9–20]"), left out like footnotes. */
const skipStyle = /^(mt|imt|mte|h|toc|r|mr|ip|ipi|ipr|is|io|iot|iq|ib|ili|im|imi|ie|iex)\d?$/

/** Inline elements that keep their text without styling. `pn` marks a proper name (Biblica's
 *  Chinese); `optionalLineBreak` is an empty hint for where a long table cell may wrap. */
const transparentTags = new Set(['w', 'nd', 'qs', 'bk', 'wh', 'bd', 'sc', 'char', 'table', 'pn', 'optionalLineBreak'])

export type ParseResult = {
  books: Map<BookId, Chapter[]>
  /** Problems that make the output untrustworthy, such as scripture text outside a verse. */
  problems: string[]
}

function blockKind(tag: string, rawStyle: string): BlockKind | 'skip' {
  // Some sources (Darby) leave the style out: a plain paragraph or first-level poetry line.
  const style = rawStyle || (tag === 'q' ? 'q1' : tag)
  switch (tag) {
    case 'p':
      if (skipStyle.test(style)) return 'skip'
      if (/^li\d?$/.test(style)) return 'li'
      if (style === 'sp') return 'sp'
      if (/^(ms|s)\d?$/.test(style)) return 's'
      // Right-aligned poetry lines ("Selah"), shown as ordinary poetry lines.
      if (style === 'qr') return 'q1'
      // Embedded poetry (a song quoted inside prose), shown as ordinary poetry lines.
      if (style === 'qm' || style === 'qm1') return 'q1'
      if (style === 'qm2') return 'q2'
      // Acrostic letters ("Aleph") in Psalm 119 and Lamentations, as `qa` (BSB) or centered `qc`
      // (ASV): like WEB's, a superscription line. If a verse starts in one, it becomes a paragraph.
      if (style === 'qa' || style === 'qc') return 'd'
      // List headers and footers (`lh`, `lf`) and a letter's opening (`po`) read as paragraphs.
      if (/^(p|m|nb|pi\d?|mi|pc|pr|pm|pmo|pmc|pmr|cls|po|lh|lf)$/.test(style)) return 'p'
      break
    case 'q':
      if (style === 'q1' || style === 'q') return 'q1'
      if (style === 'q2') return 'q2'
      if (/^q[34]$/.test(style)) return 'q3'
      break
    case 'd':
    // A psalm's closing note for the music director (`qd`), like a title line.
    case 'qd':
      return 'd'
    // A table row (census and name lists in Joshua, Ezra and Nehemiah): one list line.
    case 'tr':
      return 'li'
    case 's':
      return 's'
    case 'b':
      return 'b'
  }
  throw new Error(`Unknown block <${tag} style="${style}">`)
}

const blockTags = new Set(['p', 'q', 'd', 's', 'b', 'qd', 'tr'])

export function parseUsfx(xml: string): ParseResult {
  const result: ParseResult = { books: new Map(), problems: [] }

  let bookId: BookId | null = null
  let chapters: Chapter[] = []
  let chapter: Chapter | null = null
  let block: Block | null = null
  let skipDepth = 0
  let italic = 0
  let wj = 0
  let inVerse = false
  let lastVerse = 0
  /** The last number of each chapter's latest combined verse. */
  const rangeEnds = new Map<Chapter, number>()

  const where = () => `${bookId} ${chapter?.n ?? '?'}:${lastVerse}`

  const tail = (): string => {
    const last = block?.c.at(-1)
    return typeof last === 'string' ? last : last && 't' in last ? last.t : ''
  }

  const append = (raw: string) => {
    if (!block) {
      if (chapter && raw.trim()) result.problems.push(`${where()}: text outside a block: "${raw.trim().slice(0, 40)}"`)
      return
    }
    // The KJV marks the 1769 paragraph starts with ¶; it is a typesetting mark, not part of the text.
    let text = raw.replace(/¶/g, '').replace(/\s+/g, ' ')
    // Never start a block, a verse or a styled run with the separator of the previous one.
    if (block.c.length === 0 || tail() === '' || tail().endsWith(' ')) text = text.trimStart()
    if (!text) return

    const style: Partial<TextRun> = {}
    if (italic > 0) style.i = 1
    if (wj > 0) style.wj = 1
    const last = block.c.at(-1)
    const styled = style.i || style.wj

    if (!styled) {
      if (typeof last === 'string') block.c[block.c.length - 1] = last + text
      else block.c.push(text)
    } else if (last && typeof last === 'object' && 't' in last && last.i === style.i && last.wj === style.wj) {
      last.t += text
    } else {
      block.c.push({ t: text, ...style })
    }

    if (!inVerse && text.trim() && ['p', 'q1', 'q2', 'q3', 'li'].includes(block.k)) {
      result.problems.push(`${where()}: scripture text outside a verse: "${text.trim().slice(0, 40)}"`)
    }
  }

  const finishBlock = () => {
    if (!block || !chapter) return
    const last = block.c.at(-1)
    if (typeof last === 'string') {
      const trimmed = last.trimEnd()
      if (trimmed) block.c[block.c.length - 1] = trimmed
      else block.c.pop()
    } else if (last && 't' in last) {
      last.t = last.t.trimEnd()
    }
    if (block.c.length > 0 || block.k === 'b') chapter.blocks.push(block)
    block = null
  }

  const parser = sax.parser(true)

  parser.onopentag = (node) => {
    const name = node.name
    const attrs = node.attributes as Record<string, string>

    if (name === 'book') {
      bookId = canon.has(attrs.id!) ? (attrs.id as BookId) : null
      chapters = []
      chapter = null
      block = null
      return
    }
    if (!bookId) return

    if (skipDepth > 0) {
      skipDepth++
      return
    }
    if (skipTags.has(name)) {
      skipDepth = 1
      return
    }

    if (name === 'c') {
      chapter = { n: Number(attrs.id), blocks: [] }
      chapters.push(chapter)
      lastVerse = 0
      return
    }

    if (blockTags.has(name)) {
      const kind = blockKind(name, attrs.style ?? '')
      if (kind === 'skip') {
        skipDepth = 1
        return
      }
      // Anything before the first <c> in a book is front matter.
      if (!chapter) {
        skipDepth = 1
        return
      }
      if (block) throw new Error(`${where()}: <${name}> nested inside another block`)
      block = { k: kind, c: [] }
      // Embedded poetry (`qm`): some sources (Tamil TCV) close the verse after its first line, but
      // the later lines carry on that verse, so they are not text outside a verse.
      // So do a list's opening and closing lines (`lh`, `lf`) and a letter's opening lines (`po`)
      // in the Telugu CV: in USFM, text belongs to the last verse until the next one starts.
      // So does the people's answer after each curse in Deuteronomy 27 (`pmr`, Swahili CV).
      if (/^(qm\d?|lf|lh|po|pmr)$/.test(attrs.style ?? '') && lastVerse > 0) inVerse = true
      return
    }

    switch (name) {
      case 'v': {
        // A combined verse ("17-18", once in the Tamil IRV) keeps its text under the first number,
        // marked with the last one (`to`) so the reader can show "17–18"; the others follow as
        // empty verses, like skipped ones.
        // Right-to-left Bibles (Persian, Urdu) can carry an invisible direction mark in a range ("3‏-5").
        const range = /^(\d+)(?:-(\d+))?$/.exec(attrs.id!.replace(/[\u200e\u200f\u061c]/g, ''))
        if (!range) throw new Error(`${where()}: unusual verse id "${attrs.id}" is not supported`)
        if (!block) throw new Error(`${where()}: verse ${attrs.id} outside a block`)
        // A verse that starts on a speaker-label line ends the label: the verse is a new paragraph.
        if (block.k === 'sp' && block.c.length > 0) {
          finishBlock()
          block = { k: 'p', c: [] }
        }
        // A verse inside a title-style block (BSB sets some opening verses, such as Zechariah 12:1,
        // this way) is scripture, so the block becomes an ordinary paragraph.
        if (block.k === 'd') block.k = 'p'
        const verse = Number(range[1])
        // Some translations (BSB) leave out verses such as Matthew 17:21 and skip the number. Keep
        // the number as an empty verse, as WEB does, so every translation numbers verses alike.
        for (let missing = lastVerse + 1; missing < verse; missing++) block.c.push({ v: missing })
        lastVerse = verse
        const to = range[2] ? Number(range[2]) : verse
        block.c.push(to > verse ? { v: verse, to } : { v: verse })
        // A range that ends the chapter ("9-24", Persian CV) gets its other numbers at the end.
        if (to > verse && chapter) rangeEnds.set(chapter, to)
        inVerse = true
        return
      }
      case 've':
        inVerse = false
        return
      case 'add':
      case 'tl':
      case 'it':
        italic++
        return
      case 'wj':
        wj++
        return
      case 'tc':
      case 'th':
        // Cells of a row, on one line: "King of Jericho — one".
        if (block && block.c.some((part) => typeof part === 'string' || 't' in part)) append(' — ')
        return
      case 'k':
        // A line that is only a keyword is a speaker label (Song of Songs in the Tamil IRV:
        // "the bride", "the bridegroom"), like WEB's `sp` lines. Elsewhere it is plain text.
        if (block && block.c.length === 0) block.k = 'sp'
        return
      default:
        if (transparentTags.has(name)) return
        throw new Error(`${where()}: unknown element <${name}>`)
    }
  }

  parser.onclosetag = (name) => {
    if (name === 'book') {
      if (bookId) result.books.set(bookId, chapters)
      bookId = null
      return
    }
    if (!bookId) return
    if (skipDepth > 0) {
      skipDepth--
      return
    }
    if (blockTags.has(name)) finishBlock()
    else if (name === 'add' || name === 'tl' || name === 'it') italic--
    else if (name === 'wj') wj--
  }

  parser.ontext = (text) => {
    if (bookId && skipDepth === 0) append(text)
  }

  parser.onerror = (error) => {
    throw error
  }

  parser.write(xml).close()

  // Number the rest of a combined verse that ends its chapter, as empty verses after it.
  for (const [ch, end] of rangeEnds) {
    const markers = ch.blocks.flatMap((b) => b.c.filter((part) => typeof part === 'object' && 'v' in part))
    const last = Math.max(0, ...markers.map((part) => (part as { v: number }).v))
    const home = ch.blocks.findLast((b) => b.c.some((part) => typeof part === 'object' && 'v' in part))
    for (let missing = last + 1; missing <= end && home; missing++) home.c.push({ v: missing })
  }
  return result
}
