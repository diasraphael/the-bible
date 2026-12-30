import { languageProps, textDirection } from '../bible/text-direction'
import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { getChapter, getChapterVerses, listTranslations } from '../../db/bible-store'
import type { TranslationRecord } from '../../db/database'
import {
  getChapterBookmarks,
  getChapterHighlights,
  getChapterNotes,
  getLastReadingProgress,
  saveReadingProgress,
} from '../../db/user-store'
import { bookName, chapterTitle, parseChapterRef, readerPath, type ChapterRef } from '../bible/navigation'
import { BookPicker } from './book-picker'
import { ChapterPager } from './chapter-pager'
import { ChapterText } from './chapter-text'
import { chooseInSlot, compareOrderNote, comparePartners, compareRows, setCompareWith, useCompareWith } from './compare'
import { CompareBar } from './compare-bar'
import { CompareText } from './compare-text'
import { scrollToVerse, useReadingPosition, verseAtReadingLine } from './reading-position'
import { ReaderToolbar } from './reader-toolbar'
import { useTextSize } from './text-size'
import { useVerseLayout } from './verse-layout'
import { useReadingFontClass } from './reading-font'
import { textAlignClasses, useTextAlign } from './text-align'
import { lineHeights, useLineSpacing } from './line-spacing'
import { redLetterClass, useRedLetter } from './red-letter'
import { useVerseLines } from './verse-lines'
import { VerseActions, type VerseTab } from './verse-actions'
import { wordMarksClass, useWordMarks } from './word-marks'
import { lookUpHardWord, type HardWord } from '../study/hard-words'
import { HardWordsContext, type HardWordsMarker } from '../study/hard-words-context'
import { useHardWords } from '../study/use-hard-words'
import { WordPopup } from '../study/word-popup'
import { useChapterKeys } from './chapter-keys'
import { ChapterPanel, MarginArrows } from './wide-reading'
import { usePresence } from '../../lib/use-presence'
import type { VerseMarks, WordBox } from './verse-select'

const genesis1: ChapterRef = { bookId: 'GEN', chapter: 1 }
/** No verse selected (one array, so it stays the same between renders). */
const noVerses: number[] = []
/** How long the verse panel takes to slide in or out (its transition, in VerseActions). */
const panelSlideMs = 300

/** `/read`: reopen where the user last was, else Genesis 1 in a downloaded translation. */
export function ReadRedirect() {
  const target = useLiveQuery(async () => {
    const [progress, installed] = await Promise.all([getLastReadingProgress(), listTranslations()])
    const ids = installed.map((t) => t.id)
    if (progress && ids.includes(progress.translationId)) return readerPath(progress.translationId, progress)
    const translationId = ids.includes('kjv') ? 'kjv' : ids[0]
    return translationId ? readerPath(translationId, genesis1) : '/'
  })
  return target ? <Navigate to={target} replace /> : null
}

/** `/read/:translation/:book/:chapter`, e.g. `/read/kjv/jhn/3`. */
export function ReaderPage() {
  const params = useParams()
  const translationId = params.translation ?? ''
  const ref = parseChapterRef(params.book, params.chapter)
  const bookId = ref?.bookId
  const chapterNumber = ref?.chapter

  const installed = useLiveQuery(listTranslations)
  // undefined while loading, null when the chapter is not stored.
  const chapter = useLiveQuery(
    async () => (bookId && chapterNumber ? ((await getChapter(translationId, bookId, chapterNumber)) ?? null) : null),
    [translationId, bookId, chapterNumber],
  )
  const textSize = useTextSize()
  const verseLayout = useVerseLayout()
  const fontClass = useReadingFontClass()
  const textAlign = useTextAlign()
  const lineSpacing = useLineSpacing()
  const redLetter = useRedLetter()
  const verseLines = useVerseLines()
  const wordMarks = useWordMarks()
  const [pickerOpen, setPickerOpen] = useState(false)

  const translation = installed?.find((t) => t.id === translationId)
  const compareChoice = useCompareWith()
  const partners = useMemo(
    () => (translation && installed ? comparePartners(compareChoice, translation, installed) : []),
    [compareChoice, translation, installed],
  )
  // The compared translations, joined: one value for effects and keys ('' when compare is off).
  const partnerId = partners.map((t) => t.id).join(',')
  // Compare mode: the translations' verses of this chapter, lined up by verse number.
  const rows = useLiveQuery(async () => {
    if (!partnerId || !bookId || !chapterNumber) return null
    const ids = [translationId, ...partnerId.split(',')]
    const verses = await Promise.all(ids.map((id) => getChapterVerses(id, bookId, chapterNumber)))
    return { key: `${translationId}/${partnerId}/${bookId}/${chapterNumber}`, rows: compareRows(verses) }
  }, [translationId, partnerId, bookId, chapterNumber])
  const compareKey = partnerId ? `${translationId}/${partnerId}/${bookId}/${chapterNumber}` : null
  const compareRowsReady = compareKey && rows?.key === compareKey ? rows.rows : null
  const title = ref ? chapterTitle(ref, translation?.bookNames) : null
  // Simple meanings of hard words, in English Bibles; the older ones also have old senses.
  const hardWords = useHardWords(translation?.language)
  const marker = useMemo<HardWordsMarker | null>(
    () => (hardWords && translation ? { index: hardWords.index, oldEnglish: hardWords.oldBibles.has(translation.id) } : null),
    [hardWords, translation],
  )

  const { hash } = useLocation()
  const targetVerse = Number(/^#v(\d+)$/.exec(hash)?.[1]) || null
  const textRef = useRef<HTMLDivElement>(null)
  // Set once the chapter's text is on screen, so positioning runs once per chapter (and per #vN).
  const shown =
    chapter && translation && (!partnerId || compareRowsReady) ? `${translationId}/${bookId}/${chapterNumber}` : null
  const layout = `${partnerId || 'single'}/${verseLayout}`
  // The verse being read when compare mode or the layout is switched, to stay on it in the new layout.
  const keepVerse = useRef<number | null>(null)

  // Open a chapter at the top, or at the verse in the URL (`#v4`, used by Continue reading),
  // and make that the place to continue reading from. After switching compare, stay on the verse.
  useEffect(() => {
    if (!shown || !bookId || !chapterNumber) return
    const wanted = keepVerse.current ?? targetVerse
    keepVerse.current = null
    const verse = wanted && scrollToVerse(wanted) ? wanted : 1
    if (verse === 1) window.scrollTo(0, 0)
    void saveReadingProgress(translationId, { bookId, chapter: chapterNumber, verse })
  }, [shown, layout, targetVerse, translationId, bookId, chapterNumber])

  const others = installed?.filter((t) => t.id !== translationId) ?? []
  const noteVerse = () => {
    keepVerse.current = textRef.current ? verseAtReadingLine(textRef.current) : null
  }
  const toggleCompare = () => {
    noteVerse()
    setCompareWith(partners.length ? [] : others.slice(0, 1).map((t) => t.id))
  }
  const navigate = useNavigate()
  // From the dropdowns over the chapter: another translation in a place (the first is the one
  // read, so changing it opens the chapter in that translation, at the same verse).
  const chooseTranslation = (slot: number, id: string) => {
    if (!ref) return
    const order = chooseInSlot([translationId, ...partners.map((t) => t.id)], slot, id)
    const verse = textRef.current ? verseAtReadingLine(textRef.current) : null
    noteVerse()
    setCompareWith(order.slice(1))
    if (order[0] !== translationId) void navigate(`${readerPath(order[0]!, ref)}${verse ? `#v${verse}` : ''}`)
  }
  const removeTranslation = (slot: number) => {
    noteVerse()
    setCompareWith(partners.filter((_, i) => i !== slot - 1).map((t) => t.id))
  }
  const addTranslation = () => {
    const next = others.find((t) => !partners.includes(t))
    if (!next) return
    noteVerse()
    setCompareWith([...partners, next].map((t) => t.id))
  }

  // Highlights, bookmarks and notes of this chapter, by verse.
  const marks = useLiveQuery(async () => {
    if (!bookId || !chapterNumber) return undefined
    const [highlights, bookmarks, notes] = await Promise.all([
      getChapterHighlights(bookId, chapterNumber),
      getChapterBookmarks(bookId, chapterNumber),
      getChapterNotes(bookId, chapterNumber),
    ])
    const byVerse = new Map<number, VerseMarks>()
    const mark = (verse: number, add: VerseMarks) => byVerse.set(verse, { ...byVerse.get(verse), ...add })
    for (const h of highlights) mark(h.verse, { highlight: h.color })
    for (const b of bookmarks) mark(b.verse, { bookmarked: true })
    for (const n of notes) mark(n.verse, { note: true })
    return byVerse
  }, [bookId, chapterNumber])

  // The selected verses (in order) belong to the chapter they were chosen in, so they clear on
  // leaving it. `picking`: choosing several verses with checkboxes, from the panel's Select verses.
  const [selection, setSelection] = useState<{ chapter: string; verses: number[]; word?: string; tab: VerseTab; picking?: boolean } | null>(null)
  const current = shown && selection?.chapter === shown ? selection : null
  const selectedVerses = current ? current.verses : noVerses
  const picking = Boolean(current?.picking)
  const panelOpen = selectedVerses.length > 0 || picking
  // The verse panel slides in (from the right on desktop, up on phones) and out again; while it
  // slides out it keeps showing what it showed.
  const panel = usePresence(panelOpen, panelSlideMs)
  const panelWord = current?.word
  const panelTab = current?.tab ?? 'verse'
  const [leaving, setLeaving] = useState<{ verses: number[]; picking: boolean; word?: string; tab: VerseTab }>({ verses: [], picking: false, tab: 'verse' })
  if (panelOpen && (leaving.verses !== selectedVerses || leaving.picking !== picking || leaving.word !== panelWord || leaving.tab !== panelTab)) {
    setLeaving({ verses: selectedVerses, picking, word: panelWord, tab: panelTab })
  }
  // A dotted word's meaning, in a popup beside it.
  const [popup, setPopup] = useState<{ chapter: string; verse: number; word: string; hard: HardWord; at: WordBox } | null>(null)
  const shownPopup = shown && popup?.chapter === shown ? popup : null
  // While picking, a tap ticks or unticks the verse. Otherwise a tap on a dotted word shows its
  // meaning (the verse panel stays as it is), and any other tap selects the verse on its Verse tab;
  // on another word of the selected verse it moves to that word (the tab stays); on the same word
  // or the verse number, it clears the selection.
  const selectVerse = useCallback(
    (verse: number, word?: string, at?: WordBox) => {
      if (!shown) return
      if (picking) {
        setSelection((now) => {
          if (!now) return now
          const verses = now.verses.includes(verse) ? now.verses.filter((v) => v !== verse) : [...now.verses, verse].sort((a, b) => a - b)
          return { ...now, verses }
        })
        return
      }
      const hard = at && word && !partnerId && marker ? lookUpHardWord(marker.index, word, marker.oldEnglish) : undefined
      if (hard && !hard.quiet && word && at) {
        setPopup({ chapter: shown, verse, word, hard, at })
        return
      }
      setPopup(null)
      setSelection((now) => {
        if (now?.chapter !== shown || now.verses[0] !== verse) return { chapter: shown, verses: [verse], word, tab: 'verse' }
        return word && word !== now.word ? { ...now, word } : null
      })
    },
    [shown, picking, partnerId, marker],
  )
  // From the panel: tick more verses (words and cross references are for one verse, so the Verse tab).
  const startPicking = useCallback(() => setSelection((now) => now && { ...now, picking: true, tab: 'verse', word: undefined }), [])
  const closePopup = useCallback(() => setPopup(null), [])
  // From the popup: the verse panel on the tab asked for, with the word.
  const openPanel = (tab: VerseTab) => {
    if (!shownPopup) return
    setSelection({ chapter: shownPopup.chapter, verses: [shownPopup.verse], word: shownPopup.word, tab })
    setPopup(null)
  }
  const setTab = useCallback((tab: VerseTab) => setSelection((current) => current && { ...current, tab }), [])
  const closeActions = useCallback(() => setSelection(null), [])

  // Wide screens: ← / → turn the chapter while nothing else wants the keys.
  useChapterKeys(ref, translationId, Boolean(translation) && !pickerOpen && !panelOpen && !shownPopup)

  // Then follow the verse at the top of the screen as the user scrolls.
  useReadingPosition(textRef, translationId, shown && bookId ? bookId : null, chapterNumber ?? 0)

  useEffect(() => {
    if (title && translation) document.title = `${title} (${translation.abbreviation}) · The Holy Bible`
    return () => {
      document.title = 'The Holy Bible'
    }
  }, [title, translation])

  if (!ref) {
    return (
      <Problem title="Chapter not found">
        There is no such book or chapter. <Link to="/read">Go to the reader</Link>
      </Problem>
    )
  }
  if (!installed) return null
  if (!translation) {
    const other = installed[0]
    return (
      <Problem title={`${translationId.toUpperCase()} is not on this device`}>
        Download it from <Link to="/you">Profile</Link>
        {other && (
          <>
            , or read <Link to={readerPath(other.id, ref)}>{chapterTitle(ref)} in {other.abbreviation}</Link>
          </>
        )}
        .
      </Problem>
    )
  }

  // About 62 characters a line at any text size (both fonts average ~0.53em a character),
  // plus the article's side padding (md:px-10). From lg the arrows (2.5rem each side, like the
  // tab pages' padding) take the place of the side padding, unless the verse panel has hidden them.
  const measure = 33 * textSize
  const compared = partners.length ? [translation, ...partners] : []
  // The chapter panel needs the room the verse panel takes.
  const showPanel = !panelOpen
  return (
    // On desktop the verse actions panel takes the right side, so the page makes room for it.
    <div className={`lg:transition-[padding] lg:duration-300 lg:ease-out motion-reduce:transition-none ${panel.shown ? 'lg:pe-[21.25rem]' : ''}`}>
      <ReaderToolbar
        current={ref}
        translation={translation}
        installed={installed}
        onOpenPicker={() => setPickerOpen(true)}
        compare={others.length ? { partners, onToggle: toggleCompare } : undefined}
        onBeforeLayoutChange={noteVerse}
      />
      {/* Wide screens: the text, its arrows and the chapter panel keep to the tab pages' 64rem frame. */}
      <div className="mx-auto flex w-full lg:max-w-5xl">
        <div className="relative min-w-0 flex-1">
          <MarginArrows current={ref} translationId={translationId} names={translation.bookNames} besidePanel={panel.shown} />
          <article
            style={{ '--measure': `${measure}px`, '--wide-measure': `${measure}px` } as CSSProperties}
            className={`mx-auto w-full max-w-[calc(var(--measure)+5rem)] px-7 pt-10 md:px-10 md:pt-12 lg:max-w-[min(var(--wide-measure),calc(100%-5rem))] lg:px-0 ${panelOpen ? 'pb-[calc(62dvh+1rem)] lg:pb-12' : 'pb-12'}`}
            aria-labelledby="chapter-title"
          >
            {/* Comparing, the translations' menus sit on the book's line, at the end. */}
            {/* In the translation's direction, so a right-to-left Bible's book name starts on the right, above its title. */}
            <div dir={textDirection(translation.language)} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <p {...languageProps(translation.language)} className="text-[0.8125rem] font-semibold tracking-widest text-label uppercase">
                {bookName(ref.bookId, translation.bookNames)}
              </p>
              {compared.length > 0 && (
                <CompareBar shown={compared} installed={installed} onChoose={chooseTranslation} onRemove={removeTranslation} onAdd={addTranslation} />
              )}
            </div>
            <h1 id="chapter-title" {...languageProps(translation.language)} className={`mt-1.5 text-[2.375rem] leading-[1.1] font-medium tracking-tight ${compared.length ? 'mb-2' : 'mb-7'}`}>
              {title}
            </h1>
            {compared.length > 0 && <p className="mb-6 text-sm text-ink-muted">{compareOrderNote(compared)}</p>}
            <div ref={textRef} {...languageProps(translation.language)} className={`text-reading ${fontClass} ${textAlignClasses(textAlign)} ${redLetterClass(redLetter)} ${wordMarksClass(wordMarks)}`} style={{ fontSize: `calc(${textSize}px * var(--script-scale, 1))`, '--reading-leading': lineHeights[lineSpacing] } as CSSProperties}>
              {chapter === undefined ? null : chapter === null ? (
                <p className="text-ink-muted">This chapter could not be loaded. Try removing and downloading the translation again from Profile.</p>
              ) : (
                compared.length ? (
                  compareRowsReady && (
                    <CompareText
                      rows={compareRowsReady}
                      labels={compared.map((t) => t.abbreviation)}
                      languages={compared.map((t) => t.language)}
                      marks={marks}
                      selected={selectedVerses}
                      picking={picking}
                      onSelectVerse={selectVerse}
                    />
                  )
                ) : (
                  <HardWordsContext value={marker}>
                    <ChapterText
                      blocks={chapter.blocks}
                      layout={verseLayout}
                      lines={verseLines === 'on'}
                      marks={marks}
                      selected={selectedVerses}
                      picking={picking}
                      onSelectVerse={selectVerse}
                    />
                  </HardWordsContext>
                )
              )}
            </div>
            {chapter && <Credits translations={compared.length ? compared : [translation]} />}
            <ChapterPager current={ref} translationId={translationId} onOpenPicker={() => setPickerOpen(true)} />
          </article>
        </div>
        {showPanel && (
          <ChapterPanel current={ref} translationId={translationId} names={translation.bookNames} language={translation.language} marks={marks} />
        )}
      </div>
      {panel.mounted && (
        <VerseActions
          translation={translation}
          chapterRef={ref}
          verses={panelOpen ? selectedVerses : leaving.verses}
          picking={panelOpen ? picking : leaving.picking}
          shown={panel.shown}
          onPick={startPicking}
          word={panelOpen ? panelWord : leaving.word}
          tab={panelOpen ? panelTab : leaving.tab}
          onTab={setTab}
          marker={marker}
          onClose={closeActions}
        />
      )}
      {shownPopup && (
        <WordPopup
          key={`${shownPopup.verse} ${shownPopup.word} ${shownPopup.at.left} ${shownPopup.at.top}`}
          verseRef={{ ...ref, verse: shownPopup.verse }}
          word={shownPopup.word}
          hard={shownPopup.hard}
          at={shownPopup.at}
          onClose={closePopup}
          onOpenPanel={openPanel}
        />
      )}
      {pickerOpen && <BookPicker translationId={translationId} current={ref} onClose={() => setPickerOpen(false)} />}
    </div>
  )
}

function Problem({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-xl p-6 md:p-8">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-3 text-ink-muted [&_a]:font-semibold [&_a]:text-accent [&_a]:underline">{children}</p>
    </div>
  )
}

/** The credit line a translation's license asks for (Creative Commons), under the chapter. */
function Credits({ translations }: { translations: TranslationRecord[] }) {
  const credited = translations.filter((t) => t.attribution)
  if (credited.length === 0) return null
  return (
    <div className="mt-10 flex flex-col gap-2 text-xs leading-relaxed text-ink-muted">
      {credited.map((t) => (
        // The credit is mostly English, with the translation's own title in it: left to right.
        <p key={t.id} lang={t.language} dir="ltr">
          {t.attribution}
          {[
            { href: t.sourceUrl, label: 'Source' },
            { href: t.licenseUrl, label: 'License' },
          ].map(
            ({ href, label }) =>
              href && (
                <span key={label}>
                  {' '}
                  <a href={href} target="_blank" rel="noreferrer" className="underline hover:text-accent" lang="en">
                    {label}
                  </a>
                </span>
              ),
          )}
        </p>
      ))}
    </div>
  )
}
