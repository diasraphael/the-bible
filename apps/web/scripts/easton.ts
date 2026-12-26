import { inflateSync } from 'node:zlib'
import type { DictionaryEntry } from '../src/features/bible/types.ts'

/**
 * Easton's Bible Dictionary (1897, public domain) from CrossWire's SWORD module, a compressed
 * dictionary (the zLD format):
 *
 *   .idx  8 bytes a key: offset and size of its record in .dat
 *   .dat  the key, CR LF, then the block and the entry in it that holds the text
 *   .zdx  8 bytes a block: offset and size of it in .zdt
 *   .zdt  zlib blocks, each a count, then offset and size pairs, then the entries' text
 *
 * The text is TEI: `<entryFree><title>…</title><p>…<ref>Gen. 1:1</ref>…</p></entryFree>`.
 */
export type SwordFiles = { idx: Buffer; dat: Buffer; zdx: Buffer; zdt: Buffer }

/** Every key with its TEI text, in the module's order (alphabetical). */
export function readZld({ idx, dat, zdx, zdt }: SwordFiles): [key: string, tei: string][] {
  const blocks: string[][] = []
  for (let i = 0; i < zdx.length; i += 8) {
    const raw = inflateSync(zdt.subarray(zdx.readUInt32LE(i), zdx.readUInt32LE(i) + zdx.readUInt32LE(i + 4)))
    const count = raw.readUInt32LE(0)
    const entries: string[] = []
    for (let e = 0; e < count; e++) {
      const offset = raw.readUInt32LE(4 + e * 8)
      entries.push(raw.subarray(offset, offset + raw.readUInt32LE(8 + e * 8)).toString('utf8').replace(/\0+$/, ''))
    }
    blocks.push(entries)
  }
  const out: [string, string][] = []
  for (let i = 0; i < idx.length; i += 8) {
    const record = dat.subarray(idx.readUInt32LE(i), idx.readUInt32LE(i) + idx.readUInt32LE(i + 4))
    const newline = record.indexOf('\r\n')
    if (newline < 0) throw new Error(`Easton: record ${i / 8} has no key`)
    const key = record.subarray(0, newline).toString('utf8')
    const rest = record.subarray(newline + 2)
    const text = rest.length >= 8 ? blocks[rest.readUInt32LE(0)]?.[rest.readUInt32LE(4)] : undefined
    if (text === undefined) throw new Error(`Easton: no text for ${key}`)
    out.push([key, text])
  }
  return out
}

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '’' }

/** Text without its markup: references and cross-links keep their words, spaces are tidied. */
function plain(tei: string): string {
  return tei
    .replace(/<[^>]+>/g, '')
    .replace(/&(\w+);/g, (match, name: string) => entities[name] ?? match)
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, ' ')
    .trim()
}

/** One entry as `[title, paragraphs]`. */
export function toDictionaryEntry(tei: string): DictionaryEntry {
  const title = plain(/<title>([\s\S]*?)<\/title>/.exec(tei)?.[1] ?? '')
  const paragraphs = [...tei.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((match) => plain(match[1]!)).filter(Boolean)
  return [title, paragraphs]
}
