import { books, type BookId } from '../bible/books.ts'
import { getBook } from '../bible/navigation.ts'

/**
 * Bible references typed into search: `John 3:16`, `John 3`, `jn 3`, `Genesis`, `1 Cor 13:4`,
 * `Ps 23`, `Song of Solomon 2`, `John 3:16-18` (opens at 16).
 */
export type Reference =
  | { kind: 'book'; bookId: BookId }
  | { kind: 'chapter'; bookId: BookId; chapter: number }
  | { kind: 'verse'; bookId: BookId; chapter: number; verse: number }

export type ReferenceResult = { ok: true; reference: Reference } | { ok: false; message: string }

/** Common short forms. Full names, USFM ids and unambiguous prefixes ("gen", "matt") also work. */
const abbreviations: Record<string, BookId> = {
  gn: 'GEN', ex: 'EXO', lv: 'LEV', nm: 'NUM', dt: 'DEU', jsh: 'JOS', jg: 'JDG', jdgs: 'JDG', rth: 'RUT',
  ps: 'PSA', psalm: 'PSA', pss: 'PSA', pr: 'PRO', prv: 'PRO', qoh: 'ECC', song: 'SNG', songs: 'SNG',
  songofsongs: 'SNG', canticles: 'SNG', sos: 'SNG', is: 'ISA', jr: 'JER', ezk: 'EZK', dn: 'DAN', jl: 'JOL',
  am: 'AMO', ob: 'OBA', jnh: 'JON', mc: 'MIC', na: 'NAM', hb: 'HAB', zp: 'ZEP', hg: 'HAG', zc: 'ZEC',
  ml: 'MAL', mt: 'MAT', mk: 'MRK', mr: 'MRK', lk: 'LUK', jn: 'JHN', jhn: 'JHN', ac: 'ACT', rm: 'ROM',
  phil: 'PHP', php: 'PHP', pm: 'PHM', philem: 'PHM', jas: 'JAS', jm: 'JAS', jud: 'JUD', jude: 'JUD',
  rv: 'REV', revelations: 'REV', apocalypse: 'REV',
  '1jn': '1JN', '2jn': '2JN', '3jn': '3JN', '1jo': '1JN', '2jo': '2JN', '3jo': '3JN',
  '1kgs': '1KI', '2kgs': '2KI', '1sam': '1SA', '2sam': '2SA', '1chr': '1CH', '2chr': '2CH',
  '1cor': '1CO', '2cor': '2CO', '1thess': '1TH', '2thess': '2TH', '1tim': '1TI', '2tim': '2TI',
  '1pet': '1PE', '2pet': '2PE', '1pt': '1PE', '2pt': '2PE',
}

/** Lower case, no spaces or dots; "first"/"I" before a book become "1" ("I John" → "1john"). */
function normalize(name: string): string {
  return name
    .toLowerCase()
    .replace(/^(first|1st|i)\s+/, '1')
    .replace(/^(second|2nd|ii)\s+/, '2')
    .replace(/^(third|3rd|iii)\s+/, '3')
    .replace(/[\s.]+/g, '')
}

const exact = new Map<string, BookId>()
for (const book of books) {
  exact.set(normalize(book.name), book.id)
  exact.set(book.id.toLowerCase(), book.id)
}
for (const [alias, id] of Object.entries(abbreviations)) exact.set(alias, id)

/** The book a name refers to, or null when unknown or ambiguous ("jo" could be five books). */
export function findBook(name: string): BookId | null {
  const key = normalize(name)
  if (!key) return null
  const match = exact.get(key)
  if (match) return match
  if (key.length < 3) return null
  const candidates = books.filter((book) => normalize(book.name).startsWith(key))
  return candidates.length === 1 ? candidates[0]!.id : null
}

const pattern = /^\s*((?:[123]|i{1,3}|first|second|third|1st|2nd|3rd)?\s*[a-z][a-z.\s]*?)\s*(?:(\d+)(?:\s*[:.]\s*(\d+)(?:\s*[-–]\s*\d+)?)?)?\s*$/i

/**
 * Parse a search as a reference. Returns null when it does not look like one (so it is a word
 * search), or a message when it names a book but the chapter does not exist. Verse numbers are
 * checked against the stored text by the caller, which knows how many verses a chapter has.
 */
export function parseReference(input: string): ReferenceResult | null {
  const match = pattern.exec(input)
  if (!match) return null
  const [, name, chapterText, verseText] = match
  const bookId = findBook(name!)
  if (!bookId) return null
  const book = getBook(bookId)
  if (!chapterText) return { ok: true, reference: { kind: 'book', bookId } }
  const chapter = Number(chapterText)
  if (chapter < 1 || chapter > book.chapters) {
    const count = book.chapters === 1 ? '1 chapter' : `${book.chapters} chapters`
    return { ok: false, message: `${book.name} has ${count}.` }
  }
  if (!verseText) return { ok: true, reference: { kind: 'chapter', bookId, chapter } }
  const verse = Number(verseText)
  if (verse < 1) return { ok: false, message: 'Verse numbers start at 1.' }
  return { ok: true, reference: { kind: 'verse', bookId, chapter, verse } }
}
