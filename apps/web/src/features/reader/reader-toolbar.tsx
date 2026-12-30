import { Check, ChevronDown, Columns2, Minus, Plus, Settings } from 'lucide-react'
import { useRef } from 'react'
import { useHideOnScroll } from './hide-on-scroll'
import { usePopoverBelow } from './popover-below'
import { Link } from 'react-router'
import type { TranslationRecord } from '../../db/database'
import { chapterTitle, readerPath, type ChapterRef } from '../bible/navigation'
import { ThemePicker } from '../theme/theme-picker'
import { AlignPicker } from './align-picker'
import { FontPicker } from './font-picker'
import { LayoutPicker } from './layout-picker'
import { ReaderSwitches } from './reader-switches'
import { SpacingPicker } from './spacing-picker'
import { setTextSize, stepTextSize, textSizes, useTextSize } from './text-size'

/** Reader top bar: passage button, translation menu and the reading settings panel (gear). */
export function ReaderToolbar({
  current,
  translation,
  installed,
  onOpenPicker,
  compare,
  onBeforeLayoutChange,
}: {
  current: ChapterRef
  translation: TranslationRecord
  installed: TranslationRecord[]
  onOpenPicker: () => void
  /** Offered only when another translation is downloaded. `partner` is set while comparing. */
  compare?: { partners: readonly TranslationRecord[]; onToggle: () => void }
  /** Called just before the layout setting changes, to keep the reader on the same verse. */
  onBeforeLayoutChange?: () => void
}) {
  const bar = useRef<HTMLElement>(null)
  // On phones the bar slides away while reading down, for more text on screen.
  const hidden = useHideOnScroll(bar)
  return (
    <header
      ref={bar}
      className={`sticky top-0 z-10 border-b border-line bg-canvas py-2.5 ps-4 pe-3 transition-transform lg:px-0 duration-200 motion-reduce:transition-none md:py-3 ${hidden ? 'max-md:-translate-y-full' : ''}`}
    >
      {/* On wide screens the bar's contents keep to the page's frame, over the text. */}
      <div className="mx-auto flex items-center gap-1 lg:max-w-5xl lg:px-10">
        <button
          type="button"
          onClick={onOpenPicker}
          aria-label={`Choose book and chapter, currently ${chapterTitle(current, translation.bookNames)}`}
          aria-haspopup="dialog"
          className="inline-flex h-11 items-center gap-1.5 rounded-full bg-surface ps-4.5 pe-3.5 font-semibold hover:bg-accent-tint"
        >
          {chapterTitle(current, translation.bookNames)}
          <ChevronDown className="size-4 flex-none" strokeWidth={2.25} aria-hidden="true" />
        </button>
        {/* Comparing, the translations have their own menus under the heading. */}
        {!compare?.partners.length && <TranslationMenu current={current} translation={translation} installed={installed} />}
        {compare && (
          <button
            type="button"
            onClick={compare.onToggle}
            aria-pressed={compare.partners.length > 0}
            aria-label={
              compare.partners.length
                ? `Compare translations, on: ${[translation, ...compare.partners].map((t) => t.abbreviation).join(', ').replace(/, ([^,]+)$/, ' and $1')}`
                : 'Compare translations'
            }
            className="flex size-11 flex-none items-center justify-center rounded-full text-ink-muted hover:bg-surface hover:text-ink aria-pressed:bg-accent-tint aria-pressed:text-accent"
          >
            <Columns2 className="size-4.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
        <span className="flex-1" />
        <TextPanel onBeforeLayoutChange={onBeforeLayoutChange} />
      </div>
    </header>
  )
}

const popoverClasses =
  'fixed inset-auto top-[4.25rem] end-3 m-0 w-[min(20rem,calc(100vw-1.5rem))] rounded-lg border border-line bg-canvas p-2 text-ink shadow-xl'

function TranslationMenu({
  current,
  translation,
  installed,
}: {
  current: ChapterRef
  translation: TranslationRecord
  installed: TranslationRecord[]
}) {
  const popover = useRef<HTMLDivElement>(null)
  usePopoverBelow(popover, 'start')
  const close = () => popover.current?.hidePopover()
  return (
    <>
      <button
        type="button"
        popoverTarget="translation-menu"
        aria-label={`${translation.abbreviation}, ${translation.name}: change translation`}
        className="inline-flex h-11 min-w-11 items-center justify-center gap-1 rounded-full px-3 text-sm font-semibold text-ink-muted hover:bg-surface hover:text-ink"
      >
        {translation.abbreviation}
        <ChevronDown className="size-4 flex-none" strokeWidth={2.25} aria-hidden="true" />
      </button>
      <div ref={popover} id="translation-menu" popover="auto" className={popoverClasses}>
        <p className="px-2.5 pt-1.5 pb-1 text-xs font-semibold tracking-widest text-ink-muted uppercase">
          On this device
        </p>
        <ul>
          {installed.map((t) => (
            <li key={t.id}>
              <Link
                to={readerPath(t.id, current)}
                onClick={close}
                aria-current={t.id === translation.id ? 'true' : undefined}
                className="flex min-h-13 items-center justify-between rounded-md px-2.5 hover:bg-surface aria-[current=true]:bg-surface"
              >
                <span>
                  <span className="block font-semibold">{t.abbreviation}</span>
                  <span className="block text-sm text-ink-muted">{t.name}</span>
                </span>
                {t.id === translation.id && (
                  <Check className="size-5 flex-none text-accent" strokeWidth={2.5} aria-hidden="true" />
                )}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mx-1 my-1.5 h-px bg-line" />
        <Link
          to="/you"
          onClick={close}
          className="flex min-h-13 items-center gap-2.5 rounded-md px-2.5 font-semibold text-accent hover:bg-surface"
        >
          <Plus className="size-5 flex-none" strokeWidth={2.25} aria-hidden="true" />
          Add translation
        </Link>
      </div>
    </>
  )
}

function TextPanel({ onBeforeLayoutChange }: { onBeforeLayoutChange?: () => void }) {
  const size = useTextSize()
  const smallest = size === textSizes[0]
  const largest = size === textSizes[textSizes.length - 1]
  const panel = useRef<HTMLDivElement>(null)
  usePopoverBelow(panel, 'end')
  return (
    <>
      <button
        type="button"
        popoverTarget="text-panel"
        aria-label="Reading settings"
        className="flex size-11 items-center justify-center rounded-full hover:bg-surface"
      >
        <Settings className="size-5.5" strokeWidth={1.75} aria-hidden="true" />
      </button>
      <div ref={panel} id="text-panel" popover="auto" aria-label="Reading settings" className={`${popoverClasses} max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain p-4`}>
        <p className="mb-2 text-xs font-semibold tracking-widest text-ink-muted uppercase">Text size</p>
        <div className="flex items-center justify-between gap-2 rounded-lg bg-surface p-1">
          <button
            type="button"
            onClick={() => setTextSize(stepTextSize(size, -1))}
            disabled={smallest}
            aria-label="Smaller text"
            className="flex size-11 items-center justify-center rounded-md hover:bg-accent-tint disabled:opacity-40 disabled:hover:bg-transparent"
          >
            <Minus className="size-5" strokeWidth={2} aria-hidden="true" />
          </button>
          <span className="tabular-nums" aria-live="polite">
            {size} px
          </span>
          <button
            type="button"
            onClick={() => setTextSize(stepTextSize(size, 1))}
            disabled={largest}
            aria-label="Larger text"
            className="flex size-11 items-center justify-center rounded-md hover:bg-accent-tint disabled:opacity-40 disabled:hover:bg-transparent"
          >
            <Plus className="size-5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <div className="mt-5">
          <FontPicker />
        </div>
        <div className="mt-5">
          <LayoutPicker onBeforeChange={onBeforeLayoutChange} />
        </div>
        <div className="mt-5">
          <SpacingPicker />
        </div>
        <div className="mt-5">
          <AlignPicker />
        </div>
        <div className="mt-4">
          <ReaderSwitches />
        </div>
        <div className="mt-5">
          <ThemePicker />
        </div>
      </div>
    </>
  )
}
