import { Check, ChevronDown, Plus, X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import type { TranslationRecord } from '../../db/database'
import { maxCompared } from './compare'

/**
 * Compare mode, beside the chapter's heading: a menu button for each translation shown (the one
 * being read first), listing the downloaded translations. Choosing one already shown swaps the
 * two. The others can be taken away from their menus, and while fewer than three are shown,
 * another added with +.
 */
export function CompareBar({
  shown,
  installed,
  onChoose,
  onRemove,
  onAdd,
}: {
  shown: readonly TranslationRecord[]
  installed: readonly TranslationRecord[]
  onChoose: (slot: number, translationId: string) => void
  onRemove: (slot: number) => void
  onAdd: () => void
}) {
  const canAdd = shown.length < maxCompared && installed.length > shown.length
  return (
    <div className="ms-auto flex items-center gap-1.5" role="group" aria-label="Translations compared">
      {shown.map((translation, slot) => (
        <TranslationChoice
          key={slot}
          slot={slot}
          translation={translation}
          shown={shown}
          installed={installed}
          onChoose={(id) => onChoose(slot, id)}
          onRemove={slot > 0 ? () => onRemove(slot) : undefined}
        />
      ))}
      {canAdd && (
        <button
          type="button"
          onClick={onAdd}
          aria-label="Add translation"
          title="Add translation"
          className="flex size-9 flex-none items-center justify-center rounded-full border border-dashed border-ink-muted text-ink-muted hover:text-ink"
        >
          <Plus className="size-4" strokeWidth={2.25} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

const menuWidth = 288
const edge = 12

/** One place's translation: a button that opens the list of downloaded translations under it. */
function TranslationChoice({
  slot,
  translation,
  shown,
  installed,
  onChoose,
  onRemove,
}: {
  slot: number
  translation: TranslationRecord
  shown: readonly TranslationRecord[]
  installed: readonly TranslationRecord[]
  onChoose: (translationId: string) => void
  /** Stop showing this one (not offered for the translation being read). */
  onRemove?: () => void
}) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const place = slot === 0 ? 'Translation read' : `Translation ${slot + 1}`

  // Under its button (above it if there is no room below), kept on screen; scrolling closes it.
  useEffect(() => {
    const element = menu.current
    if (!element) return
    const onToggle = (event: Event) => {
      if ((event as ToggleEvent).newState !== 'open') return
      const box = button.current!.getBoundingClientRect()
      element.style.left = `${Math.max(edge, Math.min(box.left, innerWidth - menuWidth - edge))}px`
      const height = element.offsetHeight || 280
      const below = box.bottom + 6 + height <= innerHeight - edge
      element.style.top = below ? `${box.bottom + 6}px` : `${Math.max(edge, box.top - 6 - height)}px`
    }
    const onScroll = () => element.matches(':popover-open') && element.hidePopover()
    element.addEventListener('toggle', onToggle)
    element.addEventListener('beforetoggle', onToggle)
    addEventListener('scroll', onScroll, { passive: true })
    return () => {
      element.removeEventListener('toggle', onToggle)
      element.removeEventListener('beforetoggle', onToggle)
      removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <>
      <button
        ref={button}
        type="button"
        popoverTarget={id}
        aria-label={`${place}: ${translation.abbreviation}, ${translation.name}`}
        className="flex h-9 flex-none items-center gap-1.5 rounded-full bg-surface ps-3 pe-2 text-[0.8125rem] font-semibold hover:text-accent"
      >
        {translation.abbreviation}
        <ChevronDown className="size-3.5 text-ink-muted" strokeWidth={2.5} aria-hidden="true" />
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        aria-label={place}
        style={{ width: `min(${menuWidth}px, calc(100vw - ${2 * edge}px))` }}
        className="fixed inset-auto m-0 max-h-[min(24rem,70dvh)] overflow-y-auto rounded-lg border border-line bg-canvas p-2 text-ink shadow-xl"
      >
        <p className="px-2.5 pt-1.5 pb-1 text-xs font-semibold tracking-widest text-ink-muted uppercase">{place}</p>
        <ul>
          {installed.map((t) => {
            const current = t.id === translation.id
            const elsewhere = !current && shown.some((s) => s.id === t.id)
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => {
                    menu.current?.hidePopover()
                    if (!current) onChoose(t.id)
                  }}
                  aria-current={current ? 'true' : undefined}
                  className="flex min-h-13 w-full items-center justify-between gap-3 rounded-md px-2.5 text-start hover:bg-surface aria-[current=true]:bg-surface"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold">{t.abbreviation}</span>
                    <span className="block truncate text-sm text-ink-muted">{t.name}</span>
                  </span>
                  {current ? (
                    <Check className="size-5 flex-none text-accent" strokeWidth={2.5} aria-hidden="true" />
                  ) : (
                    elsewhere && <span className="flex-none text-xs text-ink-muted">Shown · swap</span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
        {onRemove && (
          <>
            <div className="mx-1 my-1.5 h-px bg-line" />
            <button
              type="button"
              onClick={() => {
                menu.current?.hidePopover()
                onRemove()
              }}
              className="flex min-h-12 w-full items-center gap-2.5 rounded-md px-2.5 text-start font-semibold text-accent hover:bg-surface"
            >
              <X className="size-5 flex-none" strokeWidth={2.25} aria-hidden="true" />
              Stop comparing with {translation.abbreviation}
            </button>
          </>
        )}
      </div>
    </>
  )
}
