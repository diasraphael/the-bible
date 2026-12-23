import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { ChapterRef } from '../bible/navigation'
import { BookList } from './book-list'

/**
 * "Find a passage" from the design, as a modal dialog over the reader: focus stays inside and
 * Escape closes it. Render it only while open.
 */
export function BookPicker({
  onClose,
  translationId,
  current,
}: {
  onClose: () => void
  translationId: string
  current: ChapterRef
}) {
  const dialog = useRef<HTMLDialogElement>(null)

  // Mounted only while open: show as a modal, with the current book in view.
  useEffect(() => {
    dialog.current?.showModal()
    dialog.current?.querySelector(`[data-book="${current.bookId}"]`)?.scrollIntoView({ block: 'center' })
  }, [current.bookId])

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="book-picker-title"
      className="m-0 h-dvh max-h-none w-full max-w-none bg-canvas text-ink backdrop:bg-ink/30 md:m-auto md:h-[min(52rem,90dvh)] md:max-w-xl md:rounded-lg md:shadow-xl"
    >
      <div className="flex h-full flex-col px-5 pt-5 md:px-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="book-picker-title" className="text-3xl font-bold tracking-tight">
            Find a passage
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface"
          >
            <X className="size-6" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        <BookList translationId={translationId} current={current} onSelect={onClose} listClassName="flex-1 overflow-y-auto pb-8" />
      </div>
    </dialog>
  )
}
