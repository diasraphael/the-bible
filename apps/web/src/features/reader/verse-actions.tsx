import { languageProps } from '../bible/text-direction'
import { useLiveQuery } from 'dexie-react-hooks'
import { Bookmark, Check, Copy, ListChecks, MessageSquare, Share, X, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { getVerses } from '../../db/bible-store'
import { highlightColors, type NoteRecord, type TranslationRecord, type VerseRef } from '../../db/database'
import {
  getBookmark,
  getHighlight,
  getNote,
  removeBookmarks,
  removeHighlights,
  saveBookmarks,
  saveHighlights,
  saveNote,
} from '../../db/user-store'
import { versesTitle, type ChapterRef } from '../bible/navigation'
import { copyText, quoteMessage } from '../bible/share-verse'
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
 * The selected verses' panel, in three tabs: Verse (highlight, copy, share, save and a note),
 * Words (simple meanings and the original words) and Cross references. Select verses ticks more
 * verses (`picking`): then it is the Verse tab alone, acting on all the ticked verses (no note:
 * notes are one per verse), and Done ends it.
 * A bottom sheet on phones (on tablets beside the icon rail, its content kept to a phone's width)
 * and a panel on the right on desktop. It is not modal: tapping
 * another verse moves the selection (or ticks it, while picking), and Escape or Close clears it.
 */
export function VerseActions({
  translation,
  chapterRef,
  verses,
  picking,
  shown,
  onPick,
  word,
  tab,
  onTab,
  marker,
  onClose,
}: {
  translation: TranslationRecord
  chapterRef: ChapterRef
  /** The selected verses, in order: one, or while picking any number (none yet, too). */
  verses: readonly number[]
  /** Ticking several verses, from Select verses. */
  picking: boolean
  /** On screen; false while sliding in (the first frame) and out, when it cannot be used. */
  shown: boolean
  onPick: () => void
  /** The word tapped in the verse, if any: the Words tab shows it first. */
  word?: string
  tab: VerseTab
  onTab: (tab: VerseTab) => void
  /** The hard-words list, for the Words tab; null outside English Bibles. */
  marker: HardWordsMarker | null
  onClose: () => void
}) {
  const { bookId, chapter } = chapterRef
  // The first verse stands for the selection where only one verse makes sense (words, notes).
  const verse = verses[0] ?? 0
  const verseRef: VerseRef = { bookId, chapter, verse }
  const single = !picking && verses.length === 1
  const none = verses.length === 0
  const key = verses.join(',')
  const data = useLiveQuery(async () => {
    const refs = key ? key.split(',').map((v) => ({ bookId, chapter, verse: Number(v) })) : []
    const [texts, highlights, bookmarks, note] = await Promise.all([
      getVerses(translation.id, refs),
      Promise.all(refs.map(getHighlight)),
      Promise.all(refs.map(getBookmark)),
      refs.length === 1 ? getNote(refs[0]!) : undefined,
    ])
    const colors = new Set(highlights.map((h) => h?.color))
    return {
      key,
      refs,
      lines: refs.map((ref, i) => ({ verse: ref.verse, text: texts[i]?.text ?? '' })),
      // The color every selected verse has, if they all have the same one.
      highlight: colors.size === 1 ? [...colors][0] : undefined,
      anyHighlighted: highlights.some(Boolean),
      bookmarked: bookmarks.length > 0 && bookmarks.every(Boolean),
      note,
    }
  }, [translation.id, bookId, chapter, key])

  const panel = useRef<HTMLElement>(null)
  const titleId = useId()
  const tabsId = useId()
  const [status, setStatus] = useState<{ key: string; message: string } | null>(null)
  const last = verses.at(-1)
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

  // On phones, scroll the (last) verse up if the sheet covers it, also whenever the sheet grows (note
  // editor, another tab, a list that has loaded).
  useLayoutEffect(() => {
    const sheet = panel.current
    if (!sheet || !last || matchMedia(desktop).matches) return
    const uncover = () => {
      const parts = [...document.querySelectorAll(`[data-verse="${last}"]`)]
      if (!parts.length) return
      const bottom = Math.max(...parts.map((part) => part.getBoundingClientRect().bottom))
      const overlap = bottom - (sheet.getBoundingClientRect().top - 16)
      if (overlap > 0) scrollBy({ top: overlap, behavior: 'smooth' })
    }
    uncover()
    const observer = new ResizeObserver(uncover)
    observer.observe(sheet)
    return () => observer.disconnect()
  }, [last])

  const reference = none ? 'Select verses' : versesTitle(chapterRef, verses, translation.bookNames)
  const say = (message: string) => setStatus({ key, message })
  const ready = data?.key === key
  const text = ready ? passageText(data.lines) : ''

  async function copy() {
    if (!text) return
    say((await copyText(quoteMessage(text, reference, translation.abbreviation))) ? 'Copied' : "Couldn't copy")
  }


  function openNote() {
    onTab('verse')
    setNoteOpenFor(verse)
    // The editor is in the panel already on desktop, and appears on phones; focus it either way.
    requestAnimationFrame(() => panel.current?.querySelector('textarea')?.focus())
  }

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
      inert={!shown}
      className={`transition-transform duration-300 ease-out motion-reduce:transition-none ${shown ? '' : 'translate-y-full lg:translate-y-0 lg:translate-x-full rtl:lg:-translate-x-full'} fixed inset-x-0 bottom-0 z-20 max-h-[62dvh] overflow-y-auto rounded-t-[1.625rem] bg-sheet px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-ink shadow-[0_-10px_32px_rgb(30_26_20/0.2)] outline-none md:start-[4.5rem] md:px-[max(1.25rem,calc((100%-4.5rem-36rem)/2))] lg:start-auto lg:top-0 lg:w-[21.25rem] lg:max-h-none lg:rounded-none lg:border-s lg:border-line lg:bg-canvas lg:px-6 lg:pt-6 lg:shadow-none`}
    >
      <div className="mx-auto mb-1.5 h-1 w-10 rounded-full bg-line lg:hidden" aria-hidden="true" />

      <div className="flex items-center justify-between">
        <p className="hidden text-xs font-semibold tracking-widest text-label uppercase lg:block">
          {picking ? `${verses.length} ${verses.length === 1 ? 'verse' : 'verses'} selected` : 'Selected verse'}
        </p>
        {/* Desktop shows the reference larger below; the heading stays for screen readers, so headings run h1, h2, h3. */}
        <div className="flex items-baseline gap-2 lg:sr-only">
          <h2 id={titleId} {...languageProps(translation.language)} className="text-[1.0625rem] font-semibold">
            {reference}
          </h2>
          <span className="text-sm text-ink-muted">{translation.abbreviation}</span>
        </div>
        {picking ? (
          <button type="button" onClick={onClose} className="-me-1 h-10 rounded-full bg-accent px-5 text-sm font-semibold text-on-accent hover:bg-accent-hover">
            Done
          </button>
        ) : (
          <button type="button" onClick={onClose} aria-label="Close" className="-me-2.5 flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface">
            <X className="size-5.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Desktop shows the verses themselves; on phones they are right above the sheet. */}
      <div className="mb-2 hidden lg:block">
        <p className="text-xl font-medium" aria-hidden="true">
          <span {...languageProps(translation.language)}>{reference}</span> <span className="text-sm font-normal text-ink-muted">{translation.abbreviation}</span>
        </p>
        <div {...languageProps(translation.language)} className="mt-2 max-h-[40dvh] overflow-y-auto leading-relaxed">
          {ready &&
            (single ? (
              <p>{data.lines[0]?.text}</p>
            ) : (
              data.lines.map((line) => (
                <p key={line.verse} className="mb-1.5">
                  <sup className="me-1 text-[0.7em] font-medium text-verse-number">{line.verse}</sup>
                  {line.text}
                </p>
              ))
            ))}
        </div>
      </div>
      {picking && <p className="mt-0.5 mb-3 text-sm text-ink-muted lg:mt-1">Tap verses to tick or untick them.</p>}

      <div hidden={!single} role="tablist" aria-label="Verse panel" onKeyDown={onTabKey} className="-mx-1 mt-1 mb-4 flex border-b border-line lg:mt-3">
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
            // Pressed when every selected verse has this color; tapping it then takes it off them all.
            const on = ready && !none && data.highlight === color
            return (
              <button
                key={color}
                type="button"
                aria-pressed={on}
                aria-label={highlightStyles[color].name}
                disabled={none}
                // Tapping the verse's own color again takes the highlight off.
                onClick={() => ready && void (on ? removeHighlights(data.refs) : saveHighlights(data.refs, color))}
                className={`flex size-11 items-center justify-center rounded-full border text-accent aria-pressed:border-2 aria-pressed:border-accent disabled:opacity-40 ${highlightStyles[color].swatch}`}
              >
                {on && <Check className="size-4.5" strokeWidth={2.5} aria-hidden="true" />}
              </button>
            )
          })}
          <button
            type="button"
            aria-label="Remove highlight"
            disabled={!ready || !data.anyHighlighted}
            onClick={() => ready && void removeHighlights(data.refs)}
            className="flex size-11 items-center justify-center rounded-full border border-dashed border-ink-muted text-ink-muted disabled:opacity-40"
          >
            <X className="size-4.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className={`mt-4.5 grid gap-1 ${single ? 'grid-cols-5' : 'grid-cols-3'}`}>
          <Action icon={Copy} disabled={none} onClick={() => void copy()}>
            Copy
          </Action>
          {single && (
            <Action icon={MessageSquare} onClick={openNote} filled={ready && Boolean(data.note)}>
              Note
            </Action>
          )}
          <Action icon={Share} disabled={none} onClick={() => text && setSharing(true)}>
            Share
          </Action>
          <Action
            icon={Bookmark}
            disabled={none}
            pressed={ready && data.bookmarked}
            filled={ready && data.bookmarked}
            onClick={() => ready && void (data.bookmarked ? removeBookmarks(data.refs) : saveBookmarks(data.refs))}
          >
            {ready && data.bookmarked ? 'Saved' : 'Save'}
          </Action>
          {single && (
            <Action icon={ListChecks} onClick={onPick}>
              Select verses
            </Action>
          )}
        </div>

        <p role="status" className="mt-2 min-h-5 text-center text-sm text-ink-muted">
          {status?.key === key ? status.message : ''}
        </p>

        {ready && single && (
          <div className={noteOpen || data.note ? 'block' : 'hidden lg:block'}>
            <NoteEditor key={`${bookId}.${chapter}.${verse}`} verseRef={verseRef} note={data.note} />
          </div>
        )}
      </div>

      <div id={`${tabsId}-words-panel`} role="tabpanel" aria-labelledby={`${tabsId}-words`} hidden={tab !== 'words'}>
        {tab === 'words' && ready && single && (
          <VerseWords translation={translation} verseRef={verseRef} text={text} word={word} marker={marker} />
        )}
      </div>

      <div id={`${tabsId}-references-panel`} role="tabpanel" aria-labelledby={`${tabsId}-references`} hidden={tab !== 'references'}>
        {tab === 'references' && single && <CrossReferencesList translation={translation} verseRef={verseRef} />}
      </div>

      {sharing && text && (
        <ShareVerseDialog
          translation={translation}
          verseRef={{ ...verseRef, through: last }}
          reference={reference}
          text={text}
          onClose={() => setSharing(false)}
        />
      )}
    </section>
  )
}

/** The verses' text as one passage, with "…" where verses in between are left out. */
function passageText(lines: readonly { verse: number; text: string }[]): string {
  return lines.map((line, i) => (i > 0 && line.verse !== lines[i - 1]!.verse + 1 ? `… ${line.text}` : line.text)).join(' ')
}

function Action({
  icon: Icon,
  onClick,
  pressed,
  filled,
  disabled,
  children,
}: {
  icon: LucideIcon
  onClick: () => void
  disabled?: boolean
  pressed?: boolean
  filled?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      disabled={disabled}
      className="group flex flex-col items-center gap-2 text-center text-[0.8125rem] leading-tight font-medium disabled:opacity-40"
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-surface lg:size-12 group-hover:bg-accent-tint group-aria-pressed:text-accent">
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
