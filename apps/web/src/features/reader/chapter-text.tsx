import { Bookmark, Check, MessageSquare } from 'lucide-react'
import { useContext, useMemo, type ReactNode } from 'react'
import type { Block, BlockKind, Inline, TextRun } from '../bible/types'
import { markHardWords } from '../study/hard-words'
import { HardWordsContext, type HardWordsMarker } from '../study/hard-words-context'
import type { VerseLayout } from './verse-layout'
import { verseBlocksOf, versePartsOf, type VersePart } from './verse-parts'
import { verseTapHandler, verseTextClasses, type VerseMarks, type VerseSelection } from './verse-select'

type Props = VerseSelection & {
  blocks: Block[]
  layout?: VerseLayout
  /** A light line under each verse (verse-by-verse layout only). */
  lines?: boolean
}

/**
 * Renders a chapter's blocks. Text sizes are in `em`, so the reader's text size setting
 * (set as font-size on the container) scales everything together.
 *
 * Each verse's text is wrapped in spans marked `data-verse`, so a verse can be tapped,
 * highlighted and shown as selected, even when it runs over several poetry lines.
 *
 * In the verse-by-verse layout each verse becomes its own paragraph, with its number in a
 * margin on the left so every verse's text starts at the same edge, and (`lines`) a light line under it.
 */
export function ChapterText({
  blocks: chapterBlocks,
  layout = 'paragraphs',
  lines = false,
  marks,
  selected = none,
  picking = false,
  onSelectVerse,
}: Props) {
  const blocks = useMemo(() => (layout === 'verses' ? verseBlocksOf(chapterBlocks) : chapterBlocks), [layout, chapterBlocks])
  const parts = useMemo(() => versePartsOf(blocks), [blocks])
  const onClick = verseTapHandler(onSelectVerse)

  return (
    // Keyboard users select a verse with its number, which is a button; this adds tapping the text.
    <div className={`leading-(--reading-leading) ${layout === 'verses' ? '[&>p]:mb-[0.65em]' : ''}`} onClick={onClick}>
      {blocks.map((block, index) => (
        <BlockView key={index} block={block} parts={parts[index]} marks={marks} selected={selected} picking={picking} gutter={layout === 'verses'} lines={lines} />
      ))}
    </div>
  )
}

const none: readonly number[] = []

const blockClasses: Record<Exclude<BlockKind, 'b' | 's' | 'd'>, string> = {
  p: 'mb-[1em]',
  // Poetry: each line on its own, indented by level, with wrapped lines hanging further in.
  q1: 'ps-[1.5em] -indent-[1em]',
  q2: 'ps-[2.5em] -indent-[1em]',
  q3: 'ps-[3.5em] -indent-[1em]',
  li: 'ps-[1.5em] -indent-[1em]',
  sp: 'mt-[0.75em] text-[0.85em] font-semibold tracking-wide text-ink-muted uppercase',
}

type BlockProps = {
  block: Block
  parts: VersePart[] | null
  marks?: ReadonlyMap<number, VerseMarks>
  selected: readonly number[]
  picking: boolean
  /** Verse numbers in a left margin (verse-by-verse layout). */
  gutter: boolean
  lines: boolean
}

// Verse-by-verse margin numbers take 1.6em, of which up to 1.25rem hangs into the page's side
// padding, so the verse text lines up (nearly) with the chapter title instead of being indented.
const verseLineClasses = 'border-b border-line/60 pb-[0.65em] last:border-b-0'

function BlockView({ block, parts, marks, selected, picking, gutter, lines }: BlockProps) {
  switch (block.k) {
    case 'b':
      return <div className="h-[0.75em]" aria-hidden="true" />
    case 's':
      return (
        <h2 className="mt-[1.5em] mb-[0.5em] text-[0.85em] font-semibold tracking-wide text-label first:mt-0">
          <Inlines items={block.c} />
        </h2>
      )
    case 'd':
      return (
        <p className="mb-[0.75em] text-[0.9em] text-ink-muted italic">
          <Inlines items={block.c} />
        </p>
      )
    default:
      return (
        <p className={parts && gutter ? `${blockClasses[block.k]} relative ps-[max(0px,calc(1.6em-1.25rem))] ${lines ? verseLineClasses : ''}` : blockClasses[block.k]}>
          {parts ? <VerseParts parts={parts} marks={marks} selected={selected} picking={picking} gutter={gutter} /> : <Inlines items={block.c} />}
        </p>
      )
  }
}

function VerseParts({
  parts,
  marks,
  selected,
  picking,
  gutter,
}: {
  parts: VersePart[]
  marks?: ReadonlyMap<number, VerseMarks>
  selected: readonly number[]
  picking: boolean
  gutter: boolean
}) {
  return parts.map((part, index) => {
    if (part.kind === 'number') {
      return (
        <VerseNumber
          key={index}
          verse={part.verse}
          through={part.through}
          marks={marks?.get(part.verse)}
          selected={selected.includes(part.verse)}
          picking={picking}
          gutter={gutter}
        />
      )
    }
    // A number inside a combined verse ("3–5") shows nothing, but a link to it lands on the range.
    if (part.kind === 'joined') return <span key={index} id={`v${part.verse}`} className="scroll-mt-24" />
    if (part.verse === null) return <Runs key={index} items={part.items} />
    return (
      <span key={index} data-verse={part.verse} className={verseTextClasses(marks?.get(part.verse), selected.includes(part.verse), picking)}>
        <Runs items={part.items} marked />
      </span>
    )
  })
}

/**
 * The verse number, which is also the keyboard way to open the verse's actions. A combined verse
 * shows its range ("3–5", `through`), and acts as its first verse. While picking
 * verses it is a checkbox, with a box drawn before the number (below it in the margin).
 * Inline before the verse's text, or (`gutter`) in the paragraph's left margin, with the
 * bookmark and note marks stacked under it. Sizes are in the number's own em (0.6 of the text).
 */
export function VerseNumber({
  verse,
  through,
  marks,
  selected,
  picking = false,
  gutter = false,
}: {
  verse: number
  through?: number
  marks?: VerseMarks
  selected: boolean
  picking?: boolean
  gutter?: boolean
}) {
  const iconClasses = gutter ? 'size-[1.1em]' : 'ms-[0.2em] inline size-[1.1em] align-[-0.1em]'
  return (
    <sup
      id={`v${verse}`}
      className={
        gutter
          ? 'absolute -start-[min(2.667em,1.25rem)] top-[calc(1.05em+(var(--reading-leading)-1.7)*0.8333em)] flex w-[2.2em] scroll-mt-24 flex-col items-end gap-[0.35em] text-[0.6em] leading-none font-medium whitespace-nowrap text-verse-number'
          : `me-[0.3em] ms-[0.15em] scroll-mt-24 text-[0.6em] font-medium text-verse-number first:ms-0 ${picking ? 'align-[-0.35em]' : 'align-[0.45em]'}`
      }
    >
      <button
        type="button"
        data-verse={verse}
        aria-label={through ? `Verses ${verse}–${through}` : `Verse ${verse}`}
        {...(picking ? { role: 'checkbox', 'aria-checked': selected } : { 'aria-pressed': selected })}
        className={`rounded-sm aria-pressed:text-accent ${picking ? `inline-flex items-center gap-[0.35em] ${gutter ? 'flex-col-reverse' : ''}` : ''}`}
      >
        {picking && (
          <span
            className={`flex size-[1.9em] flex-none items-center justify-center rounded-[0.4em] border-[0.14em] ${selected ? 'border-accent bg-accent text-on-accent' : 'border-ink-muted bg-canvas'}`}
            aria-hidden="true"
          >
            {selected && <Check className="size-[1.4em]" strokeWidth={3} />}
          </span>
        )}
        {through ? `${verse}–${through}` : verse}
      </button>
      {marks?.bookmarked && (
        <Bookmark className={`${iconClasses} text-accent`} fill="currentColor" strokeWidth={2} aria-label="Saved" />
      )}
      {marks?.note && (
        <MessageSquare className={`${iconClasses} text-accent`} strokeWidth={2.25} aria-label="Has a note" />
      )}
    </sup>
  )
}

/** `marked`: verse text, whose words with a simple meaning are marked `data-hard` (English Bibles). */
function Runs({ items, marked = false }: { items: (string | TextRun)[]; marked?: boolean }) {
  const marker = useContext(HardWordsContext)
  const words = marked ? marker : null
  return items.map((item, index) => {
    if (typeof item === 'string') return words ? <Marked key={index} text={item} marker={words} /> : item
    // Italics mark words the translators added. Words of Jesus are marked `data-wj`, which the
    // reader colors red when that setting is on.
    const plain: ReactNode = words ? <Marked key={index} text={item.t} marker={words} /> : item.t
    const text = item.i ? <em key={index}>{plain}</em> : plain
    return item.wj ? (
      <span key={index} data-wj="">
        {text}
      </span>
    ) : (
      text
    )
  })
}

/** Text with its hard words in spans; the reader draws the dotted line when that setting is on. */
function Marked({ text, marker }: { text: string; marker: HardWordsMarker }) {
  const parts = markHardWords(text, marker.index, marker.oldEnglish)
  if (parts.length === 1 && typeof parts[0] === 'string') return text
  return parts.map((part, index) =>
    typeof part === 'string' ? (
      part
    ) : (
      <span key={index} data-hard="">
        {part.word}
      </span>
    ),
  )
}

/** Text of non-verse blocks (headings, superscriptions). */
function Inlines({ items }: { items: Inline[] }) {
  return <Runs items={items.filter((item): item is string | TextRun => typeof item === 'string' || !('v' in item))} />
}
