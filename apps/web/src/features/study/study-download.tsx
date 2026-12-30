import { Download, RotateCw, Trash2 } from 'lucide-react'
import { cancelDownload, dismissFailure, useDownloads } from '../download/download-manager'
import { formatMegabytes } from '../download/format'

type Stored = { textHash: string; bytes: number }
type Offered = { textHash: string; bytes: number; license: string }

/**
 * A study download (cross references, original words) on this device: download, progress,
 * update and remove. In Profile → Study, and (compact, without Remove) in the verse panel until it
 * is downloaded.
 */
export function StudyDownload<I extends Stored, E extends Offered>({
  name,
  label,
  pitch,
  about,
  amount,
  downloadId,
  info,
  entry,
  start,
  remove: removeData,
  compact = false,
}: {
  /** "Cross references", as a heading. */
  name: string
  /** "cross references", inside sentences and button names. */
  label: string
  /** The compact row's line, in the verse panel. */
  pitch: string
  /** What it is, before the manifest is known (offline). */
  about: string
  /** "341,506 links between verses", from what is stored or offered. */
  amount: (data: I | E) => string
  downloadId: string
  /** What is stored: null when not downloaded, undefined while loading. */
  info: I | null | undefined
  entry: E | undefined
  start: (entry: E) => Promise<boolean>
  remove: () => Promise<void>
  compact?: boolean
}) {
  const state = useDownloads()[downloadId]
  if (info === undefined) return null

  const download = () => entry && void start(entry)
  const update = info && entry && entry.textHash !== info.textHash ? entry : undefined
  const detail = info
    ? `${amount(info)} · ${update ? `Update available · ${formatMegabytes(update.bytes)}` : formatMegabytes(info.bytes)}`
    : entry
      ? `${amount(entry)} · ${entry.license} · ${formatMegabytes(entry.bytes)}`
      : about

  async function remove() {
    if (confirm(`Remove the ${label} from this device? You can always download again.`)) await removeData()
  }

  return (
    <div className={compact ? '' : 'border-b border-line'}>
      <div className={`flex items-center justify-between gap-4 ${compact ? 'flex-wrap' : 'min-h-15 py-2'}`}>
        <div>
          {!compact && <p className="font-semibold">{name}</p>}
          <p className="text-sm text-ink-muted">
            {compact ? pitch : detail}
          </p>
        </div>
        {!state && (
          <div className="flex items-center gap-1">
            {(update || !info) && (
              <button
                type="button"
                onClick={download}
                disabled={!entry}
                aria-label={`${info ? 'Update' : 'Download'} ${label}${entry ? `, ${formatMegabytes(entry.bytes)}` : ''}`}
                className="flex h-11 items-center gap-2 rounded-full border-[1.5px] border-accent px-4 text-sm font-semibold text-accent hover:bg-accent-tint disabled:opacity-50"
              >
                {info ? (
                  <RotateCw className="size-4.5" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Download className="size-4.5" strokeWidth={2} aria-hidden="true" />
                )}
                {info ? 'Update' : 'Download'}
              </button>
            )}
            {info && !compact && (
              <button
                type="button"
                onClick={() => void remove()}
                aria-label={`Remove ${label} from this device`}
                className="flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface hover:text-accent"
              >
                <Trash2 className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
      {!info && !entry && !state && (
        <p className="pb-3 text-sm text-ink-muted">Connect to the internet to download.</p>
      )}
      {state?.status === 'failed' && (
        <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
          <p className="flex-1 text-sm">{state.message}</p>
          <button
            type="button"
            onClick={download}
            className="flex h-11 items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-on-accent hover:bg-accent-hover"
          >
            <RotateCw className="size-4.5" strokeWidth={2} aria-hidden="true" />
            Try again
          </button>
          <button
            type="button"
            onClick={() => dismissFailure(downloadId)}
            className="h-11 rounded-full px-4 text-sm font-semibold text-ink-muted hover:bg-surface"
          >
            Dismiss
          </button>
        </div>
      )}
      {state?.status === 'downloading' && (
        <div className="flex items-center gap-3 py-3">
          <div className="flex-1">
            <progress
              value={state.received}
              max={state.total}
              aria-label={`Downloading ${label}`}
              className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-surface [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-surface [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-accent"
            />
            <p className="mt-1.5 text-sm text-ink-muted tabular-nums" aria-live="polite">
              {state.received >= state.total
                ? 'Saving to this device…'
                : `${formatMegabytes(state.received)} of ${formatMegabytes(state.total)}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => cancelDownload(downloadId)}
            disabled={state.received >= state.total}
            className="h-11 rounded-full bg-surface px-4 text-sm font-semibold text-ink hover:bg-accent-tint disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  )
}
