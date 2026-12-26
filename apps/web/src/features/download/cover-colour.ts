/**
 * Cloth colours for the covers the app draws: deep enough for gold lettering in both themes.
 * Each Bible keeps its colour wherever it is listed.
 */
const cloth = {
  wine: '#7a2230',
  green: '#1f4a44',
  navy: '#233b63',
  plum: '#5a2c5e',
  brown: '#6e4413',
  teal: '#24545f',
  olive: '#3d3a2f',
  maroon: '#4f2a2a',
} as const

export const coverColours = Object.values(cloth)

/** Chosen so that Bibles listed next to each other, and those in one language, differ. */
const chosen: Record<string, keyof typeof cloth> = {
  kjv: 'wine',
  web: 'navy',
  bsb: 'teal',
  asv: 'green',
  rv: 'plum',
  ylt: 'brown',
  dby: 'olive',
  wbs: 'maroon',
  gnv: 'wine',
  tamirv: 'green',
  tamtcv: 'brown',
  hinirv: 'maroon',
  hincv: 'teal',
  malirv: 'navy',
  malsv: 'wine',
  malcv: 'olive',
  telirv: 'plum',
  telcv: 'teal',
}

/** Gold leaf, for the lettering and rules. */
export const coverGold = '#e9c97f'

/** The same colour for a Bible every time: chosen above, or from its id for a Bible added later. */
export function coverColour(id: string): string {
  const named = chosen[id]
  if (named) return cloth[named]
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return coverColours[hash % coverColours.length]!
}
