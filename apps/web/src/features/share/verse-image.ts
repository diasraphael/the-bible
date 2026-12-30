/**
 * A verse as a picture to post: the verse, its reference and the app's name, in the app's fonts
 * and colours. Drawn on a canvas, so it needs no server and works offline.
 */

export type ImageStyle = 'cream' | 'midnight' | 'wine'
export type ImageShape = 'square' | 'story'

export const imageStyles: Record<ImageStyle, { name: string; background: string; text: string; accent: string; muted: string }> = {
  // The light theme's canvas, ink and wine.
  cream: { name: 'Cream', background: '#faf7f0', text: '#1e1a14', accent: '#832732', muted: '#665e50' },
  // The dark theme's midnight and gold.
  midnight: { name: 'Midnight', background: '#0f1420', text: '#eef0f5', accent: '#f0c27a', muted: '#a9b2c6' },
  // The brand wine, with gold.
  wine: { name: 'Wine', background: '#832732', text: '#ffffff', accent: '#f0c27a', muted: '#f2dfe1' },
}

/** Square for posts, 9:16 for stories and status updates. */
export const imageShapes: Record<ImageShape, { name: string; width: number; height: number }> = {
  square: { name: 'Square', width: 1080, height: 1080 },
  story: { name: 'Story', width: 1080, height: 1920 },
}

export type VerseImage = {
  text: string
  /** "John 3:16", in the translation's language. */
  reference: string
  abbreviation: string
  /** A credit line the translation's license asks for, or nothing for public-domain text. */
  credit?: string
  style: ImageStyle
  shape: ImageShape
  /** The reader's font choice: Literata or DM Sans. */
  font: 'serif' | 'sans'
  /** The translation's writing direction: Arabic, Persian or Urdu verses read right to left. */
  direction?: 'ltr' | 'rtl'
}

/** Measures a line of text at the font set on the canvas; injected so layout can be tested. */
export type Measure = (text: string, size: number) => number

/**
 * Breaks text into lines no wider than `width`, at spaces. A word wider than a line gets a line
 * of its own (it overflows a little rather than being cut).
 */
export function wrapText(text: string, size: number, width: number, measure: Measure): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word
    if (line && measure(candidate, size) > width) {
      lines.push(line)
      line = word
    } else {
      line = candidate
    }
  }
  if (line) lines.push(line)
  return lines
}

/** Line height of the verse, as a multiple of its size. */
export const leading = 1.45

/**
 * The largest text size, in steps of 2 between `max` and `min`, whose wrapped lines fit
 * `height`. At the smallest size the lines that do not fit end with an ellipsis.
 */
export function fitText(text: string, box: { width: number; height: number }, sizes: { max: number; min: number }, measure: Measure) {
  for (let size = sizes.max; size >= sizes.min; size -= 2) {
    const lines = wrapText(text, size, box.width, measure)
    if (lines.length * size * leading <= box.height) return { size, lines }
  }
  const size = sizes.min
  const lines = wrapText(text, size, box.width, measure)
  const room = Math.max(1, Math.floor(box.height / (size * leading)))
  if (lines.length <= room) return { size, lines }
  const kept = lines.slice(0, room)
  kept[room - 1] = `${kept[room - 1]} …`
  return { size, lines: kept }
}

/**
 * "Hindi Indian Revised Version · © Bridge Connectivity Solutions · CC BY-SA 4.0", from a
 * translation's credit line; nothing for public-domain translations, which have none.
 */
export function imageCredit(translation: { name: string; attribution?: string }): string | undefined {
  if (!translation.attribution) return undefined
  const match = /©\s*[\d,\s–-]*(.+?),\s*(CC [A-Z-]+ \d\.\d)/.exec(translation.attribution)
  return match ? `${translation.name} · © ${match[1]} · ${match[2]}` : translation.name
}

const families = {
  serif: '"Literata Variable", Georgia, serif',
  sans: '"DM Sans Variable", system-ui, sans-serif',
}
const sansFamily = families.sans

/** Lucide's open book, the app's logo, on a 24-unit grid. */
const bookIcon = ['M12 7v14', 'M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z']

/** Draws the picture; fonts must be loaded first (see `renderVerseImage`). */
export function drawVerseImage(canvas: HTMLCanvasElement, image: VerseImage) {
  const { width, height } = imageShapes[image.shape]
  const colors = imageStyles[image.style]
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')

  const story = image.shape === 'story'
  const margin = 110
  const textFamily = families[image.font]
  const measure: Measure = (line, size) => {
    ctx.font = `400 ${size}px ${textFamily}`
    return ctx.measureText(line).width
  }

  ctx.fillStyle = colors.background
  ctx.fillRect(0, 0, width, height)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  // Room for the verse, between a top margin and the footer (app name and credit).
  const creditSize = 22
  const creditLines = image.credit ? wrapText(image.credit, creditSize, width - 2 * margin, (line, size) => {
    ctx.font = `500 ${size}px ${sansFamily}`
    return ctx.measureText(line).width
  }) : []
  const footer = 150 + creditLines.length * creditSize * 1.4
  const referenceSize = story ? 38 : 34
  const top = story ? 260 : 120
  const box = { width: width - 2 * margin, height: height - top - footer - referenceSize * 3.2 }
  const { size, lines } = fitText(image.text, box, story ? { max: 76, min: 32 } : { max: 64, min: 28 }, measure)

  // The verse and its reference, centred together in the room.
  const lineHeight = size * leading
  const block = lines.length * lineHeight + referenceSize * 3.2
  let y = top + Math.max(0, (box.height + referenceSize * 3.2 - block) / 2)

  // A short rule above the verse, in the accent colour.
  ctx.fillStyle = colors.accent
  ctx.fillRect(width / 2 - 36, y - 6, 72, 4)
  y += 34

  // The verse and its reference in the translation's direction, so punctuation ends the line on its side.
  ctx.direction = image.direction ?? 'ltr'
  ctx.fillStyle = colors.text
  ctx.font = `400 ${size}px ${textFamily}`
  for (const line of lines) {
    y += lineHeight
    ctx.fillText(line, width / 2, y - (lineHeight - size) / 2)
  }

  y += referenceSize * 1.9
  ctx.font = `600 ${referenceSize}px ${sansFamily}`
  ctx.fillStyle = colors.accent
  ctx.fillText(`${image.reference} · ${image.abbreviation}`, width / 2, y)
  ctx.direction = 'ltr'

  // Footer: the logo and app name, then the credit the license asks for.
  let footerY = height - 90 - creditLines.length * creditSize * 1.4
  const nameSize = 28
  ctx.font = `600 ${nameSize}px ${sansFamily}`
  const name = 'The Holy Bible'
  const nameWidth = ctx.measureText(name).width
  const iconSize = 34
  const gap = 12
  const startX = width / 2 - (iconSize + gap + nameWidth) / 2
  ctx.save()
  ctx.translate(startX, footerY - iconSize + 6)
  ctx.scale(iconSize / 24, iconSize / 24)
  ctx.strokeStyle = colors.accent
  ctx.lineWidth = 1.75
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const path of bookIcon) ctx.stroke(new Path2D(path))
  ctx.restore()
  ctx.fillStyle = colors.muted
  ctx.textAlign = 'left'
  ctx.fillText(name, startX + iconSize + gap, footerY)
  ctx.textAlign = 'center'

  ctx.font = `500 ${creditSize}px ${sansFamily}`
  for (const line of creditLines) {
    footerY += creditSize * 1.4
    ctx.fillText(line, width / 2, footerY + 8)
  }
}

/** Loads the fonts the picture uses (they may not have been needed on screen yet), then draws it as a PNG. */
export async function renderVerseImage(image: VerseImage): Promise<Blob> {
  const sample = `${image.text} ${image.reference}`
  await Promise.all([
    document.fonts.load(`400 40px ${families[image.font]}`, sample),
    document.fonts.load(`600 40px ${sansFamily}`, sample),
    document.fonts.load(`500 40px ${sansFamily}`, sample),
  ]).catch(() => undefined)
  const canvas = document.createElement('canvas')
  drawVerseImage(canvas, image)
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not make the image'))), 'image/png'))
}
