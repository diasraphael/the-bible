import { useLiveQuery } from 'dexie-react-hooks'
import { Bookmark, Check, Copy, MessageSquare, Share, X, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { getVerse } from '../../db/bible-store'
import { highlightColors, type NoteRecord, type TranslationRecord, type VerseRef } from '../../db/database'
import {
  getBookmark,
  getHighlight,
  getNote,
  removeBookmark,
  removeHighlight,
  saveBookmark,
  saveHighlight,
  saveNote,
} from '../../db/user-store'
import { verseTitle } from '../bible/navigation'
import { copyText, verseMessage } from '../bible/share-verse'
import { CrossReferencesList } from '../cross-references/cross-references-list'
import { ShareVerseDialog } from '../share/share-verse-dialog'
import type { HardWordsMarker } from '../study/hard-words-context'
import { VerseWords } from '../study/verse-words'
import { mediaQuery } from '../../lib/breakpoints'
import { highlightStyles } from './highlight-colors'

/** From `lg` the actions are a side panel instead of a bottom sheet. */
const desktop = mediaQuery('lg')

/** The panel's tabs: the verse's actions, its words, and its cross references. */
export type VerseTab = 'verse' | 'words' | 'references'
const tabs: { id: VerseTab; label: string }[] = [
  { id: 'verse', label: 'Verse' },
  { id: 'words', label: 'Words' },
  { id: 'references', label: 'Cross references' },
]

/**
 * The selected verse's panel, in three tabs: Verse (highlight, copy, share, save and a note),
 * Words (simple meanings and the original words) and Cross references.
 * A bottom sheet on phones (on tablets beside the icon rail, its content kept to a phone's width)
 * and a panel on the right on desktop. It is not modal: tapping
 * another verse moves the selection, and Escape or Close clears it.
 */
export function VerseActions({
  translation,
  verseRef,
  word,
  tab,
  onTab,
  marker,
  onClose,
}: {
  translation: TranslationRecord
  verseRef: VerseRef
  /** The word tapped in the verse, if any: the Words tab shows it first. */
  word?: string
  tab: VerseTab
  onTab: (tab: VerseTab) => void
  /** The hard-words list, for the Words tab; null outside English Bibles. */
  marker: HardWordsMarker | null
  onClose: () => void
}) {
  const { bookId, chapter, verse } = verseRef
  const data = useLiveQuery(async () => {
    const ref = { bookId, chapter, verse }
    const [text, highlight, bookmark, note] = await Promise.all([
      getVerse(translation.id, ref),
      getHighlight(ref),
      getBookmark(ref),
      getNote(ref),
    ])
    return { text: text?.text ?? '', highlight: highlight?.color, bookmarked: Boolean(bookmark), note, verse }
  }, [translation.id, bookId, chapter, verse])

  const panel = useRef<HTMLElement>(null)
  const titleId = useId()
  const tabsId = useId()
  const [status, setStatus] = useState<{ verse: number; message: string } | null>(null)
  const [noteOpenFor, setNoteOpenFor] = useState<number | null>(null)
  const noteOpen = noteOpenFor === verse
  const [sharing, setSharing] = useState(false)

  // Escape closes, except while writing a note or in the share dialog (which closes itself).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // The word popup and the share dialog close themselves first.
      if (event.key === 'Escape' && !(event.target as Element).matches('textarea') && !document.querySelector('dialog[open], [data-word-popup]')) onClose()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [onClose])

  // Move focus into the panel for keyboard and screen reader users, and give it back on close.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    panel.current?.focus({ preventScroll: true })
    return () => {
      if (before?.isConnected) before.focus({ preventScroll: true })
    }
  }, [])

  // On phones, scroll the verse up if the sheet covers it, also whenever the sheet grows (note
  // editor, another tab, a list that has loaded).
  useLayoutEffect(() => {
    const sheet = panel.current
    if (!sheet || matchMedia(desktop).matches) return
    const uncover = () => {
      const parts = [...document.querySelectorAll(`[data-verse="${verse}"]`)]
      if (!parts.length) return
      const bottom = Math.max(...parts.map((part) => part.getBoundingClientRect().bottom))
      const overlap = bottom - (sheet.getBoundingClientRect().top - 16)
      if (overlap > 0) scrollBy({ top: overlap, behavior: 'smooth' })
    }
    uncover()
    const observer = new ResizeObserver(uncover)
    observer.observe(sheet)
    return () => observer.disconnect()
  }, [verse])

  const reference = verseTitle(verseRef, translation.bookNames)
  const say = (message: string) => setStatus({ verse, message })

  async function copy() {
    if (!data?.text) return
    say((await copyText(verseMessage(data.text, verseRef, translation))) ? 'Copied' : "Couldn't copy")
  }


  function openNote() {
    onTab('verse')
    setNoteOpenFor(verse)
    // The editor is in the panel already on desktop, and appears on phones; focus it either way.
    requestAnimationFrame(() => panel.current?.querySelector('textarea')?.focus())
  }

  const ready = data?.verse === verse

  // Arrow keys, Home and End move between the tabs (and show them).
  function onTabKey(event: ReactKeyboardEvent) {
    const index = tabs.findIndex((t) => t.id === tab)
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[event.key]
    const next = step ? (index + step + tabs.length) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1
    if (next < 0) return
    event.preventDefault()
    onTab(tabs[next]!.id)
    document.getElementById(`${tabsId}-${tabs[next]!.id}`)?.focus()
  }
  return (
    <section
      ref={panel}
      tabIndex={-1}
      role="dialog"
      aria-labelledby={titleId}
      className="fixed inset-x-0 bottom-0 z-20 max-h-[62dvh] overflow-y-auto rounded-t-[1.625rem] bg-sheet px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-ink shadow-[0_-10px_32px_rgb(30_26_20/0.2)] outline-none md:start-[4.5rem] md:px-[max(1.25rem,calc((100%-4.5rem-36rem)/2))] lg:start-auto lg:top-0 lg:w-[21.25rem] lg:max-h-none lg:rounded-none lg:border-s lg:border-line lg:bg-canvas lg:px-6 lg:pt-6 lg:shadow-none"
    >
      <div className="mx-auto mb-1.5 h-1 w-10 rounded-full bg-line lg:hidden" aria-hidden="true" />

      <div className="flex items-center justify-between">
        <p className="hidden text-xs font-semibold tracking-widest text-label uppercase lg:block">Selected verse</p>
        <div className="flex items-baseline gap-2 lg:hidden">
          <h2 id={titleId} className="text-[1.0625rem] font-semibold">
            {reference}
          </h2>
          <span className="text-sm text-ink-muted">{translation.abbreviation}</span>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="-me-2.5 flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface">
          <X className="size-5.5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      {/* Desktop shows the verse itself; on phones it is right above the sheet. */}
      <div className="mb-2 hidden lg:block">
        <p className="text-xl font-medium" aria-hidden="true">
          {reference} <span className="text-sm font-normal text-ink-muted">{translation.abbreviation}</span>
        </p>
        <p className="mt-2 leading-relaxed">{ready ? data.text : ''}</p>
      </div>

      <div role="tablist" aria-label="Verse panel" onKeyDown={onTabKey} className="-mx-1 mt-1 mb-4 flex border-b border-line lg:mt-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            id={`${tabsId}-${t.id}`}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={`${tabsId}-${t.id}-panel`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => onTab(t.id)}
            className="-mb-px min-h-11 border-b-2 border-transparent px-3 text-sm font-semibold whitespace-nowrap text-ink-muted hover:text-ink aria-selected:border-accent aria-selected:text-ink"
          >
            {t.label}
          </button>
        ))}
      </div>

      <div id={`${tabsId}-verse-panel`} role="tabpanel" aria-labelledby={`${tabsId}-verse`} hidden={tab !== 'verse'}>
        <p className="mt-1.5 mb-2 text-[0.8125rem] font-semibold text-ink-muted ">Highlight</p>
        <div className="flex gap-3" role="group" aria-label="Highlight">
          {highlightColors.map((color) => {
            const on = ready && data.highlight === color
            return (
              <button
                key={color}
                type="button"
                aria-pressed={on}
                aria-label={highlightStyles[color].name}
                // Tapping the verse's own color again takes the highlight off.
                onClick={() => void (on ? removeHighlight(verseRef) : saveHighlight(verseRef, color))}
                className={`flex size-11 items-center justify-center rounded-full border text-accent aria-pressed:border-2 aria-pressed:border-accent ${highlightStyles[color].swatch}`}
              >
                {on && <Check className="size-4.5" strokeWidth={2.5} aria-hidden="true" />}
              </button>
            )
          })}
          <button
            type="button"
            aria-label="Remove highlight"
            disabled={!ready || !data.highlight}
            onClick={() => void removeHighlight(verseRef)}
            className="flex size-11 items-center justify-center rounded-full border border-dashed border-ink-muted text-ink-muted disabled:opacity-40"
          >
            <X className="size-4.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4.5 grid grid-cols-4 gap-2">
          <Action icon={Copy} onClick={() => void copy()}>
            Copy
          </Action>
          <Action icon={MessageSquare} onClick={openNote} filled={ready && Boolean(data.note)}>
            Note
          </Action>
          <Action icon={Share} onClick={() => ready && data.text && setSharing(true)}>
            Share
          </Action>
          <Action
            icon={Bookmark}
            pressed={ready && data.bookmarked}
            filled={ready && data.bookmarked}
            onClick={() => void (data?.bookmarked ? removeBookmark(verseRef) : saveBookmark(verseRef))}
          >
            {ready && data.bookmarked ? 'Saved' : 'Save'}
          </Action>
        </div>

        <p role="status" className="mt-2 min-h-5 text-center text-sm text-ink-muted">
          {status?.verse === verse ? status.message : ''}
        </p>

        {ready && (
          <div className={noteOpen || data.note ? 'block' : 'hidden lg:block'}>
            <NoteEditor key={`${bookId}.${chapter}.${verse}`} verseRef={verseRef} note={data.note} />
          </div>
        )}
      </div>

      <div id={`${tabsId}-words-panel`} role="tabpanel" aria-labelledby={`${tabsId}-words`} hidden={tab !== 'words'}>
        {tab === 'words' && ready && (
          <VerseWords translation={translation} verseRef={verseRef} text={data.text} word={word} marker={marker} />
        )}
      </div>

      <div id={`${tabsId}-references-panel`} role="tabpanel" aria-labelledby={`${tabsId}-references`} hidden={tab !== 'references'}>
        {tab === 'references' && <CrossReferencesList translation={translation} verseRef={verseRef} />}
      </div>

      {sharing && ready && (
        <ShareVerseDialog translation={translation} verseRef={verseRef} text={data.text} onClose={() => setSharing(false)} />
      )}
    </section>
  )
}

function Action({
  icon: Icon,
  onClick,
  pressed,
  filled,
  children,
}: {
  icon: LucideIcon
  onClick: () => void
  pressed?: boolean
  filled?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className="group flex flex-col items-center gap-2 text-[0.8125rem] font-medium"
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-surface group-hover:bg-accent-tint group-aria-pressed:text-accent">
        <Icon className="size-5.5" strokeWidth={1.75} fill={filled ? 'currentColor' : 'none'} aria-hidden="true" />
      </span>
      {children}
    </button>
  )
}

/** One note per verse. Saving an empty note deletes it. */
function NoteEditor({ verseRef, note }: { verseRef: VerseRef; note: NoteRecord | undefined }) {
  const [draft, setDraft] = useState(note?.body ?? '')
  const [saved, setSaved] = useState(false)
  const id = useId()
  const changed = draft.trim() !== (note?.body ?? '').trim()

  async function save() {
    await saveNote(verseRef, draft)
    setSaved(true)
  }

  return (
    <div className="mt-2 border-t border-line pt-4">
      <label htmlFor={id} className="text-[0.8125rem] font-semibold text-ink-muted">
        My note
      </label>
      <textarea
        id={id}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value)
          setSaved(false)
        }}
        rows={4}
        placeholder="Write what this verse says to you…"
        className="mt-2 block w-full resize-y rounded-md border border-line bg-canvas px-3.5 py-3 text-base leading-relaxed placeholder:text-ink-muted focus:border-accent focus:outline-none"
      />
      <div className="mt-3 flex items-center justify-end gap-2">
        {saved && !changed && (
          <span role="status" className="me-auto text-sm text-ink-muted">
            {note ? 'Note saved' : 'Note deleted'}
          </span>
        )}
        {note && (
          <button
            type="button"
            onClick={() => {
              setDraft('')
              void saveNote(verseRef, '').then(() => setSaved(true))
            }}
            className="h-11 rounded-full px-4 text-sm font-semibold text-ink-muted hover:bg-surface"
          >
            Delete
          </button>
        )}
        <button
          type="button"
          disabled={!changed}
          onClick={() => void save()}
          className="h-11 rounded-full bg-accent px-5 text-sm font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-40"
        >
          Save note
        </button>
      </div>
    </div>
  )
}
