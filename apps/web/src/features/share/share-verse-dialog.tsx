import { Check, Download, Share, Type, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { TranslationRecord, VerseRef } from '../../db/database'
import type { BookId } from '../bible/books'
import { verseTitle } from '../bible/navigation'
import { canShareFiles, quoteMessage, saveFile, shareFile, shareText } from '../bible/share-verse'
import { useReadingFont } from '../reader/reading-font'
import { setImageShape, setImageStyle, useImageShape, useImageStyle } from './image-choice'
import { imageCredit, imageShapes, imageStyles, renderVerseImage, type ImageShape, type ImageStyle } from './verse-image'
import { textDirection } from '../bible/text-direction'

/**
 * Share a verse as a picture (in the app's fonts and colours, ready to post) or as text.
 * A modal dialog: focus stays inside and Escape closes it. Render it only while open.
 */
export function ShareVerseDialog({
  translation,
  verseRef,
  reference: given,
  text,
  onClose,
}: {
  translation: TranslationRecord
  verseRef: VerseRef & { through?: number }
  /** The reference written out, when it is not one run of verses ("Genesis 5:1–3, 5"). */
  reference?: string
  text: string
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const style = useImageStyle()
  const shape = useImageShape()
  const font = useReadingFont()
  const reference = given ?? verseTitle(verseRef, translation.bookNames)
  const message = quoteMessage(text, reference, translation.abbreviation)
  const fileName = imageFileName(verseRef)
  const credit = imageCredit(translation)
  const { abbreviation } = translation
  const direction = textDirection(translation.language)
  const sharesFiles = useMemo(() => canShareFiles(), [])

  const [image, setImage] = useState<{ key: string; file: File; url: string } | null>(null)
  const [status, setStatus] = useState('')
  const key = `${style} ${shape} ${font} ${message}`

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  // Draw the picture again whenever the style, shape or verse changes.
  useEffect(() => {
    let current = true
    let url = ''
    renderVerseImage({ text, reference, abbreviation, credit, style, shape, font, direction })
      .then((blob) => {
        if (!current) return
        url = URL.createObjectURL(blob)
        setImage({ key, file: new File([blob], fileName, { type: 'image/png' }), url })
      })
      .catch(() => current && setStatus("Couldn't make the picture"))
    return () => {
      current = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [key, text, reference, abbreviation, credit, style, shape, font, direction, fileName])

  const ready = image?.key === key ? image : null

  async function shareImage() {
    if (!ready) return
    const result = await shareFile(ready.file)
    if (result === 'shared') onClose()
    if (result === 'failed') setStatus("Couldn't share. Try Save image.")
  }

  function save() {
    if (!ready) return
    saveFile(ready.file)
    setStatus('Saved to your downloads')
  }

  async function shareAsText() {
    const result = await shareText(message)
    if (result === 'shared') onClose()
    if (result === 'copied') setStatus('Copied to share')
    if (result === 'failed') setStatus("Couldn't share")
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="share-verse-title"
      className="m-0 h-dvh max-h-none w-full max-w-none bg-canvas text-ink backdrop:bg-ink/40 md:m-auto md:h-fit md:max-h-[94dvh] md:max-w-lg md:rounded-lg md:shadow-xl"
    >
      <div className="flex min-h-full flex-col px-5 md:min-h-0 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:px-6 md:pt-5">
        <div className="flex items-center justify-between gap-4">
          <h2 id="share-verse-title" className="text-xl font-semibold">
            Share {reference}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-me-2.5 flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface">
            <X className="size-6" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 flex flex-1 items-center justify-center md:mt-4 md:flex-none">
          <div
            className={`flex items-center justify-center overflow-hidden rounded-md border border-line shadow-sm ${shape === 'story' ? 'aspect-[9/16] h-[min(52dvh,30rem)]' : 'aspect-square w-full max-w-[min(100%,46dvh,26rem)]'}`}
            style={{ background: imageStyles[style].background }}
          >
            {ready ? (
              <img src={ready.url} alt={`${message}, as a picture`} className="size-full" />
            ) : (
              <span className="text-sm" style={{ color: imageStyles[style].muted }}>
                Making the picture…
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div role="group" aria-label="Style" className="flex gap-2.5">
            {(Object.keys(imageStyles) as ImageStyle[]).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={style === value}
                aria-label={imageStyles[value].name}
                title={imageStyles[value].name}
                onClick={() => setImageStyle(value)}
                className="flex size-11 items-center justify-center rounded-full border border-line aria-pressed:border-2 aria-pressed:border-accent"
                style={{ background: imageStyles[value].background, color: imageStyles[value].accent }}
              >
                {style === value && <Check className="size-4.5" strokeWidth={2.5} aria-hidden="true" />}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Shape" className="flex rounded-full bg-surface p-1">
            {(Object.keys(imageShapes) as ImageShape[]).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={shape === value}
                onClick={() => setImageShape(value)}
                className="h-9 rounded-full px-4 text-sm font-semibold text-ink-muted aria-pressed:bg-canvas aria-pressed:text-ink aria-pressed:shadow-sm"
              >
                {imageShapes[value].name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2 md:flex-row">
          {sharesFiles && (
            <button
              type="button"
              onClick={() => void shareImage()}
              disabled={!ready}
              className="flex h-12 items-center md:flex-1 justify-center gap-2 rounded-full bg-accent px-5 font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-50"
            >
              <Share className="size-5" strokeWidth={2} aria-hidden="true" />
              Share image
            </button>
          )}
          <button
            type="button"
            onClick={save}
            disabled={!ready}
            className={`flex h-12 items-center md:flex-1 justify-center gap-2 rounded-full px-5 font-semibold disabled:opacity-50 ${sharesFiles ? 'border-[1.5px] border-accent text-accent hover:bg-accent-tint' : 'bg-accent text-on-accent hover:bg-accent-hover'}`}
          >
            <Download className="size-5" strokeWidth={2} aria-hidden="true" />
            Save image
          </button>
        </div>
        <button
          type="button"
          onClick={() => void shareAsText()}
          className="mt-2 flex h-11 items-center justify-center gap-2 self-center rounded-full px-4 text-sm font-semibold text-ink-muted hover:bg-surface"
        >
          <Type className="size-4.5" strokeWidth={2} aria-hidden="true" />
          Share as text
        </button>
        <p role="status" className="min-h-5 text-center text-sm text-ink-muted">
          {status}
        </p>
      </div>
    </dialog>
  )
}

/** john-3-16.png, from the book's id so it reads the same in every language. */
function imageFileName(ref: { bookId: BookId; chapter: number; verse: number; through?: number }): string {
  const verses = ref.through && ref.through !== ref.verse ? `${ref.verse}-${ref.through}` : `${ref.verse}`
  return `${ref.bookId.toLowerCase()}-${ref.chapter}-${verses}.png`
}
