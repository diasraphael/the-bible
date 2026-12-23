import type { HighlightColor } from '../../db/database'

/** Names and classes for each highlight color (full class names, so Tailwind finds them). */
export const highlightStyles: Record<HighlightColor, { name: string; text: string; swatch: string }> = {
  yellow: { name: 'Yellow', text: 'bg-hl-yellow', swatch: 'bg-hl-yellow border-hl-yellow-edge' },
  green: { name: 'Green', text: 'bg-hl-green', swatch: 'bg-hl-green border-hl-green-edge' },
  blue: { name: 'Blue', text: 'bg-hl-blue', swatch: 'bg-hl-blue border-hl-blue-edge' },
  pink: { name: 'Pink', text: 'bg-hl-pink', swatch: 'bg-hl-pink border-hl-pink-edge' },
}
