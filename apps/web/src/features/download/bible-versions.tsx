import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Download, RotateCw, Search, Trash2, WifiOff, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { deleteTranslation, hasNewerText, listTranslations } from '../../db/bible-store'
import type { BibleCoverDetails, TranslationManifest } from '../bible/types'
import { BibleCover } from './bible-cover'
import { cancelDownload, dismissFailure, startDownload, useDownloads, type DownloadState } from './download-manager'
import { matchesTranslation } from './find-translation'
import { formatMegabytes } from './format'
import { useManifest } from './use-manifest'

/**
 * The design's "Bible versions" sheet (translation picker option B): translations on this
 * device, and the ones available to download. Used by the welcome screen and the Profile tab.
 */
export function BibleVersions({
  allowDelete = false,
  scrollAvailable = false,
  onDownloaded,
}: {
  /** Show Remove on translations already on the device. */
  allowDelete?: boolean
  /**
   * Keep the available Bibles in a box of fixed height that scrolls (under the search and
   * language chips), instead of one long list down the page.
   */
  scrollAvailable?: boolean
  onDownloaded?: (id: string) => void
}) {
  const installed = useLiveQuery(listTranslations)
  const { state, retry } = useManifest()
  const downloads = useDownloads()
  const [language, setLanguage] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  if (!installed) return null
  const installedIds = new Set(installed.map((t) => t.id))
  const notInstalled =
    state.status === 'ready' ? state.manifest.translations.filter((t) => !installedIds.has(t.id)) : []
  const languages = [...new Set(notInstalled.map((t) => t.language))]
  // A language whose last translation was just downloaded no longer has a chip: show all.
  const shown = languages.length > 1 && language && languages.includes(language) ? language : null
  const available = notInstalled.filter((t) => (!shown || t.language === shown) && matchesTranslation(t, query))
  const searching = query.trim() !== ''

  async function download(entry: TranslationManifest) {
    if (state.status !== 'ready') return
    if (await startDownload(entry, state.manifest.generatedFrom)) onDownloaded?.(entry.id)
  }

  async function remove(id: string, abbreviation: string) {
    const ok = confirm(`Remove ${abbreviation} from this device? Your highlights, bookmarks and notes are kept.`)
    if (ok) await deleteTranslation(id)
  }

  return (
    <div className="flex flex-col gap-6">
      {installed.length > 0 && (
        <section aria-labelledby="versions-installed">
          <ListLabel id="versions-installed">On this device</ListLabel>
          <ul>
            {installed.map((t) => {
              const entry = state.status === 'ready' ? state.manifest.translations.find((e) => e.id === t.id) : undefined
              const update = entry && hasNewerText(t, entry) ? entry : undefined
              return (
                <Row
                  key={t.id}
                  cover={{ id: t.id, abbreviation: t.abbreviation, name: t.name, language: t.language, cover: t.cover ?? entry?.cover }}
                  abbreviation={t.abbreviation}
                  name={t.name}
                  description={entry?.description}
                  detail={update ? `Update available · ${formatMegabytes(update.bytes)}` : formatMegabytes(t.bytes)}
                  below={update && <DownloadStatus entry={update} state={downloads[t.id]} onRetry={() => download(update)} />}
                >
                  <div className="flex items-center gap-1">
                    {update && !downloads[t.id] && (
                      <button
                        type="button"
                        onClick={() => download(update)}
                        aria-label={`Update ${t.abbreviation}, ${formatMegabytes(update.bytes)}`}
                        className="flex h-11 items-center gap-2 rounded-full border-[1.5px] border-accent px-4 text-sm font-semibold text-accent hover:bg-accent-tint"
                      >
                        <RotateCw className="size-4.5" strokeWidth={2} aria-hidden="true" />
                        Update
                      </button>
                    )}
                    {allowDelete ? (
                      <button
                        type="button"
                        onClick={() => remove(t.id, t.abbreviation)}
                        aria-label={`Remove ${t.abbreviation} from this device`}
                        className="flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface hover:text-accent"
                      >
                        <Trash2 className="size-5" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    ) : (
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-accent">
                        <Check className="size-4.5" strokeWidth={2.5} aria-hidden="true" />
                        Downloaded
                      </span>
                    )}
                  </div>
                </Row>
              )
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="versions-available">
        <ListLabel id="versions-available">Available</ListLabel>
        {notInstalled.length > 1 && <FindBox query={query} onChange={setQuery} />}
        {languages.length > 1 && <LanguageChips languages={languages} current={shown} onChange={setLanguage} />}
        {searching && (
          <p role="status" className="sr-only">
            {available.length} {available.length === 1 ? 'Bible' : 'Bibles'} found
          </p>
        )}
        {state.status === 'loading' && <Message>Loading translations…</Message>}
        {state.status === 'offline' && (
          <Message icon={<WifiOff className="size-5 flex-none" strokeWidth={1.75} aria-hidden="true" />} onRetry={retry}>
            Connect to the internet to download a translation.
          </Message>
        )}
        {state.status === 'error' && <Message onRetry={retry}>Couldn't load the list of translations.</Message>}
        {state.status === 'ready' && notInstalled.length === 0 && (
          <Message>Every available translation is on this device.</Message>
        )}
        {notInstalled.length > 0 && available.length === 0 && (
          <div className="flex flex-wrap items-center gap-3 py-3 text-ink-muted">
            <p className="flex-1">
              No Bibles match “{query.trim()}”{shown ? ` in ${languageName(shown)}` : ''}.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setLanguage(null)
              }}
              className="flex h-11 items-center rounded-full bg-surface px-4 text-sm font-semibold text-ink hover:bg-accent-tint"
            >
              Show all
            </button>
          </div>
        )}
        {available.length > 0 && (
          <ul
            // Scrollable, so it takes focus for keyboard users (arrow keys scroll it).
            {...(scrollAvailable
              ? { tabIndex: 0, 'aria-label': 'Available Bibles', className: 'mt-2 max-h-[min(30rem,60dvh)] overflow-y-auto overscroll-contain rounded-md border border-line px-4 outline-accent focus-visible:outline-2 [&>li:last-child]:border-b-0' }
              : {})}
          >
            {available.map((entry) => (
              <Row
                key={entry.id}
                cover={entry}
                abbreviation={entry.abbreviation}
                name={entry.name}
                description={entry.description}
                detail={`${entry.license} · ${formatMegabytes(entry.bytes)}`}
                below={<DownloadStatus entry={entry} state={downloads[entry.id]} onRetry={() => download(entry)} />}
              >
                {!downloads[entry.id] && (
                  <button
                    type="button"
                    onClick={() => download(entry)}
                    aria-label={`Download ${entry.abbreviation}, ${formatMegabytes(entry.bytes)}`}
                    className="flex h-11 items-center gap-2 rounded-full border-[1.5px] border-accent px-4 text-sm font-semibold text-accent hover:bg-accent-tint"
                  >
                    <Download className="size-4.5" strokeWidth={2} aria-hidden="true" />
                    Download
                  </button>
                )}
              </Row>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function DownloadStatus({
  entry,
  state,
  onRetry,
}: {
  entry: TranslationManifest
  state: DownloadState | undefined
  onRetry: () => void
}) {
  if (!state) return null
  if (state.status === 'failed') {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2 pb-3">
        <p className="flex-1 text-sm text-ink">{state.message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="flex h-11 items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-on-accent hover:bg-accent-hover"
        >
          <RotateCw className="size-4.5" strokeWidth={2} aria-hidden="true" />
          Try again
        </button>
        <button
          type="button"
          onClick={() => dismissFailure(entry.id)}
          aria-label={`Dismiss error for ${entry.abbreviation}`}
          className="flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface"
        >
          <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    )
  }
  const done = state.received >= state.total
  return (
    <div className="flex items-center gap-3 pb-3">
      <div className="flex-1">
        <progress
          value={state.received}
          max={state.total}
          aria-label={`Downloading ${entry.abbreviation}`}
          className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-surface [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-surface [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-accent"
        />
        <p className="mt-1.5 text-sm text-ink-muted tabular-nums" aria-live="polite">
          {done ? 'Saving to this device…' : `${formatMegabytes(state.received)} of ${formatMegabytes(state.total)}`}
        </p>
      </div>
      <button
        type="button"
        onClick={() => cancelDownload(entry.id)}
        disabled={done}
        className="h-11 rounded-full bg-surface px-4 text-sm font-semibold text-ink hover:bg-accent-tint disabled:opacity-50"
      >
        Cancel
      </button>
    </div>
  )
}

/** Narrows the available Bibles by name, abbreviation, description or language ("tamil", "1611"). */
function FindBox({ query, onChange }: { query: string; onChange: (query: string) => void }) {
  return (
    <div role="search" className="relative mt-1.5 mb-1">
      <Search className="pointer-events-none absolute start-3.5 top-3 size-5 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
      <input
        type="search"
        value={query}
        onChange={(event) => onChange(event.target.value)}
        aria-label="Search available Bibles"
        placeholder="Search by name or language"
        autoComplete="off"
        enterKeyHint="search"
        className="h-11 w-full rounded-full border border-line bg-canvas ps-11 pe-4 text-base outline-accent placeholder:text-ink-muted focus:outline-2"
      />
    </div>
  )
}

/**
 * All, or the translations in one language, each named in its own language (English, தமிழ்).
 * One row that scrolls sideways, so many languages do not push the list down; the chip cut off at
 * the edge shows there are more. Phones swipe it; wide screens, used with a mouse, get a thin scrollbar.
 */
function LanguageChips({
  languages,
  current,
  onChange,
}: {
  languages: string[]
  current: string | null
  onChange: (language: string | null) => void
}) {
  const chips = [{ code: null, label: 'All' }, ...languages.map((code) => ({ code, label: languageName(code) }))]
  return (
    <div role="group" aria-label="Language" className="-mx-1 flex gap-2 overflow-x-auto overscroll-x-contain px-1 py-2 [scrollbar-width:none] max-lg:[&::-webkit-scrollbar]:hidden lg:pb-3 lg:[scrollbar-width:thin]">
      {chips.map(({ code, label }) => (
        <button
          key={code ?? 'all'}
          type="button"
          lang={code ?? undefined}
          onClick={() => onChange(code)}
          aria-pressed={current === code}
          className="h-9 shrink-0 rounded-full border border-line px-4 whitespace-nowrap text-sm font-semibold text-ink-muted hover:bg-surface aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-on-accent"
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function languageName(code: string): string {
  try {
    const name = new Intl.DisplayNames([code], { type: 'language' }).of(code)
    return name ? name.charAt(0).toLocaleUpperCase(code) + name.slice(1) : code
  } catch {
    return code
  }
}

function Row({
  cover,
  abbreviation,
  name,
  description,
  detail,
  below,
  children,
}: {
  cover: { id: string; abbreviation: string; name: string; language?: string; cover?: BibleCoverDetails }
  abbreviation: string
  name: string
  description?: string
  detail: string
  below?: ReactNode
  children?: ReactNode
}) {
  return (
    <li className="border-b border-line">
      {/* Phones: the button under the text, which keeps the width beside the cover. From md, beside it. */}
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 py-2.5 md:grid-cols-[auto_minmax(0,1fr)_auto]">
        <div className="row-span-2 self-start md:row-span-1 md:self-center">
          <BibleCover id={cover.id} abbreviation={cover.abbreviation} name={cover.name} language={cover.language} cover={cover.cover} />
        </div>
        <div>
          <p className="font-semibold">{abbreviation}</p>
          {description && <p className="text-sm">{description}</p>}
          <p className="text-sm text-ink-muted">
            {name} · {detail}
          </p>
        </div>
        <div className="col-start-2 justify-self-start empty:hidden md:col-start-3 md:justify-self-end">{children}</div>
      </div>
      {below}
    </li>
  )
}

function ListLabel({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="mb-1 text-xs font-semibold tracking-widest text-ink-muted uppercase">
      {children}
    </h2>
  )
}

function Message({ children, icon, onRetry }: { children: string; icon?: ReactNode; onRetry?: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3 py-3 text-ink-muted">
      {icon}
      <p className="flex-1">{children}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="flex h-11 items-center gap-2 rounded-full bg-surface px-4 text-sm font-semibold text-ink hover:bg-accent-tint"
        >
          <RotateCw className="size-4.5" strokeWidth={2} aria-hidden="true" />
          Try again
        </button>
      )}
    </div>
  )
}
