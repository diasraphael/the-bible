import type { Block, BlockKind, Inline } from '../bible/types'

/**
 * Renders a chapter's blocks. Text sizes are in `em`, so the reader's text size setting
 * (set as font-size on the container) scales everything together.
 */
export function ChapterText({ blocks }: { blocks: Block[] }) {
  return (
    <div className="leading-[1.75]">
      {blocks.map((block, index) => (
        <BlockView key={index} block={block} />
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

function BlockView({ block }: { block: Block }) {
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
          <Inlines items={block.c} />
        </p>
      )
  }
}

function Inlines({ items }: { items: Inline[] }) {
  return items.map((item, index) => {
    if (typeof item === 'string') return item
    if ('v' in item) {
      return (
        <sup
          key={index}
          id={`v${item.v}`}
          className="me-[0.3em] ms-[0.15em] scroll-mt-24 align-[0.45em] text-[0.6em] font-semibold text-ink-muted first:ms-0"
        >
          {item.v}
        </sup>
      )
    }
    // Italics mark words the translators added; words of Jesus are kept but not colored.
    return item.i ? <em key={index}>{item.t}</em> : item.t
  })
}
