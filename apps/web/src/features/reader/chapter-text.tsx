import { Bookmark, MessageSquare } from 'lucide-react'
import { useMemo, type MouseEvent } from 'react'
import type { HighlightColor } from '../../db/database'
import type { Block, BlockKind, Inline, TextRun } from '../bible/types'
import { highlightStyles } from './highlight-colors'
import { versePartsOf, type VersePart } from './verse-parts'

/** What the user has added to a verse. */
export type VerseMarks = { highlight?: HighlightColor; bookmarked?: boolean; note?: boolean }

type Props = {
  blocks: Block[]
  marks?: ReadonlyMap<number, VerseMarks>
  selected?: number | null
  /** Tap (or Enter on a verse number) selects a verse; on the selected verse, clears it. */
  onSelectVerse?: (verse: number | null) => void
}

/**
 * Renders a chapter's blocks. Text sizes are in `em`, so the reader's text size setting
 * (set as font-size on the container) scales everything together.
 *
 * Each verse's text is wrapped in spans marked `data-verse`, so a verse can be tapped,
 * highlighted and shown as selected, even when it runs over several poetry lines.
 */
export function ChapterText({ blocks, marks, selected = null, onSelectVerse }: Props) {
  const parts = useMemo(() => versePartsOf(blocks), [blocks])

  function onClick(event: MouseEvent<HTMLDivElement>) {
    const target = (event.target as Element).closest<HTMLElement>('[data-verse]')
    if (!target || !onSelectVerse) return
    // Selecting words to copy them is not a tap on the verse.
    const selection = window.getSelection()
    if (selection && !selection.isCollapsed && !target.matches('button')) return
    const verse = Number(target.dataset.verse)
    onSelectVerse(verse === selected ? null : verse)
  }

  return (
    // Keyboard users select a verse with its number, which is a button; this adds tapping the text.
    <div className="leading-[1.75]" onClick={onClick}>
      {blocks.map((block, index) => (
        <BlockView key={index} block={block} parts={parts[index]} marks={marks} selected={selected} />
      ))}
    </div>
  )
}

const blockClasses: Record<Exclude<BlockKind, 'b' | 's' | 'd'>, string> = {
  p: 'mb-[0.75em]',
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
  selected: number | null
}

function BlockView({ block, parts, marks, selected }: BlockProps) {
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
        <p className={blockClasses[block.k]}>
          {parts ? <VerseParts parts={parts} marks={marks} selected={selected} /> : <Inlines items={block.c} />}
        </p>
      )
  }
}

function VerseParts({ parts, marks, selected }: { parts: VersePart[]; marks?: ReadonlyMap<number, VerseMarks>; selected: number | null }) {
  return parts.map((part, index) => {
    if (part.kind === 'number') {
      return <VerseNumber key={index} verse={part.verse} marks={marks?.get(part.verse)} selected={part.verse === selected} />
    }
    if (part.verse === null) return <Runs key={index} items={part.items} />
    const highlight = marks?.get(part.verse)?.highlight
    const classes = [
      'cursor-pointer rounded-[0.25em] py-[0.15em] box-decoration-clone',
      highlight ? highlightStyles[highlight].text : '',
      part.verse === selected ? 'underline decoration-ink-muted decoration-dotted decoration-[0.08em] underline-offset-[0.3em]' : '',
    ]
    return (
      <span key={index} data-verse={part.verse} className={classes.join(' ')}>
        <Runs items={part.items} />
      </span>
    )
  })
}

/** The verse number, which is also the keyboard way to open the verse's actions. */
function VerseNumber({ verse, marks, selected }: { verse: number; marks?: VerseMarks; selected: boolean }) {
  return (
    <sup id={`v${verse}`} className="me-[0.3em] ms-[0.15em] scroll-mt-24 align-[0.45em] text-[0.6em] font-semibold text-ink-muted first:ms-0">
      <button
        type="button"
        data-verse={verse}
        aria-label={`Verse ${verse}`}
        aria-pressed={selected}
        className="rounded-sm aria-pressed:text-accent"
      >
        {verse}
      </button>
      {marks?.bookmarked && (
        <Bookmark className="ms-[0.2em] inline size-[1.1em] align-[-0.1em] text-accent" fill="currentColor" strokeWidth={2} aria-label="Saved" />
      )}
      {marks?.note && (
        <MessageSquare className="ms-[0.2em] inline size-[1.1em] align-[-0.1em] text-accent" strokeWidth={2.25} aria-label="Has a note" />
      )}
    </sup>
  )
}

function Runs({ items }: { items: (string | TextRun)[] }) {
  return items.map((item, index) => {
    if (typeof item === 'string') return item
    // Italics mark words the translators added; words of Jesus are kept but not colored.
    return item.i ? <em key={index}>{item.t}</em> : item.t
  })
}

/** Text of non-verse blocks (headings, superscriptions). */
function Inlines({ items }: { items: Inline[] }) {
  return <Runs items={items.filter((item): item is string | TextRun => typeof item === 'string' || !('v' in item))} />
}
