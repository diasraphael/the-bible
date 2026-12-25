import type { BookId } from '../src/features/bible/books.ts'
import type { CrossReference, VerseRef } from '../src/features/cross-references/codes.ts'

/** OpenBible.info's book codes (OSIS) to ours (USFM). */
const osisBooks: Record<string, BookId> = {
  Gen: 'GEN', Exod: 'EXO', Lev: 'LEV', Num: 'NUM', Deut: 'DEU', Josh: 'JOS', Judg: 'JDG', Ruth: 'RUT',
  '1Sam': '1SA', '2Sam': '2SA', '1Kgs': '1KI', '2Kgs': '2KI', '1Chr': '1CH', '2Chr': '2CH', Ezra: 'EZR',
  Neh: 'NEH', Esth: 'EST', Job: 'JOB', Ps: 'PSA', Prov: 'PRO', Eccl: 'ECC', Song: 'SNG', Isa: 'ISA',
  Jer: 'JER', Lam: 'LAM', Ezek: 'EZK', Dan: 'DAN', Hos: 'HOS', Joel: 'JOL', Amos: 'AMO', Obad: 'OBA',
  Jonah: 'JON', Mic: 'MIC', Nah: 'NAM', Hab: 'HAB', Zeph: 'ZEP', Hag: 'HAG', Zech: 'ZEC', Mal: 'MAL',
  Matt: 'MAT', Mark: 'MRK', Luke: 'LUK', John: 'JHN', Acts: 'ACT', Rom: 'ROM', '1Cor': '1CO', '2Cor': '2CO',
  Gal: 'GAL', Eph: 'EPH', Phil: 'PHP', Col: 'COL', '1Thess': '1TH', '2Thess': '2TH', '1Tim': '1TI',
  '2Tim': '2TI', Titus: 'TIT', Phlm: 'PHM', Heb: 'HEB', Jas: 'JAS', '1Pet': '1PE', '2Pet': '2PE',
  '1John': '1JN', '2John': '2JN', '3John': '3JN', Jude: 'JUD', Rev: 'REV',
}

/** `Gen.1.1` → Genesis 1:1. */
export function parseOsisVerse(text: string): VerseRef {
  const match = /^(\w+)\.(\d+)\.(\d+)$/.exec(text)
  const bookId = match && osisBooks[match[1]!]
  if (!match || !bookId) throw new Error(`Unknown verse "${text}"`)
  return { bookId, chapter: Number(match[2]), verse: Number(match[3]) }
}

/** `Prov.8.22-Prov.8.30` → Proverbs 8:22-30; a single verse has no end. */
export function parseOsisReference(text: string): CrossReference {
  const [first, last, extra] = text.split('-')
  if (!first || extra !== undefined) throw new Error(`Unknown reference "${text}"`)
  const start = parseOsisVerse(first)
  if (!last) return { start }
  // A passage may run on into the next chapter, or even the next book (Leviticus 27:34-Numbers 1:1).
  return { start, end: parseOsisVerse(last) }
}

export type Row = { from: VerseRef; to: CrossReference; votes: number }

/**
 * OpenBible.info's cross_references.txt: a header line, then `From Verse<TAB>To Verse<TAB>Votes`.
 * Rows with fewer than `minVotes` votes (readers marked them unhelpful) are left out.
 */
export function parseCrossReferences(text: string, minVotes: number): Row[] {
  const rows: Row[] = []
  const lines = text.split('\n')
  if (!lines[0]?.startsWith('From Verse\tTo Verse\tVotes')) throw new Error('Not an OpenBible.info cross reference file')
  for (const [i, line] of lines.slice(1).entries()) {
    if (!line.trim()) continue
    const [from, to, votesText] = line.split('\t')
    const votes = Number(votesText)
    if (!from || !to || !Number.isInteger(votes)) throw new Error(`Line ${i + 2}: cannot read "${line}"`)
    if (votes < minVotes) continue
    rows.push({ from: parseOsisVerse(from), to: parseOsisReference(to), votes })
  }
  return rows
}
