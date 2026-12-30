import type { BibleCoverDetails } from '../bible/types'
import { coverColour, coverGold } from './cover-colour'
import { languageProps } from '../bible/text-direction'

/**
 * A small book cover for a Bible in the list, drawn by the app: cloth in the Bible's own colour,
 * its title in its own script, the abbreviation and the year in gold. Not a publisher's cover:
 * those belong to the publishers, and each translation is printed with many. Decorative: the row
 * beside it says the same in text.
 */
export function BibleCover({
  id,
  abbreviation,
  name,
  language,
  cover,
}: {
  id: string
  abbreviation: string
  name: string
  language?: string
  cover?: BibleCoverDetails
}) {
  return (
    <span
      aria-hidden="true"
      data-cover={id}
      className="relative flex h-19 w-14 flex-none flex-col items-center overflow-hidden rounded-e-[0.3rem] rounded-s-[0.15rem] ps-2 pe-1 pt-2.5 pb-1.5 text-center font-reading shadow-[0_1px_2px_rgb(0_0_0/0.25),0_3px_8px_rgb(0_0_0/0.12)]"
      style={{ backgroundColor: coverColour(id), color: coverGold }}
    >
      {/* The spine, and the light falling across the cloth. */}
      <span className="absolute inset-y-0 start-0 w-1 bg-black/30" />
      <span className="absolute inset-0 bg-linear-to-br from-white/12 to-transparent" />
      <span className="absolute inset-x-1.5 top-1 h-px opacity-60" style={{ backgroundColor: coverGold }} />
      <span className="absolute inset-x-1.5 bottom-1 h-px opacity-60" style={{ backgroundColor: coverGold }} />
      <span {...languageProps(language)} className="line-clamp-4 text-[0.5rem] leading-[1.2] [overflow-wrap:anywhere]">
        {cover?.title ?? name}
      </span>
      <span className="mt-auto text-[0.75rem] leading-none font-semibold tracking-wide">{abbreviation}</span>
      {cover && <span className="mt-0.5 text-[0.5rem] leading-none opacity-85 tabular-nums">{cover.year}</span>}
    </span>
  )
}
