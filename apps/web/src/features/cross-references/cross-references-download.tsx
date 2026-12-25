import { useLiveQuery } from 'dexie-react-hooks'
import { Download, RotateCw, Trash2 } from 'lucide-react'
import { deleteCrossReferences, getCrossReferencesInfo } from '../../db/cross-references-store'
import { cancelDownload, crossReferencesDownload, dismissFailure, startCrossReferencesDownload, useDownloads } from '../download/download-manager'
import { formatMegabytes } from '../download/format'
import { useLatestManifest } from '../download/use-manifest'

const count = new Intl.NumberFormat('en-US')

/**
 * Cross references on this device: download, progress, update and remove. In You → Bibles, and
 * (compact, without Remove) in the verse panel until they are downloaded.
 */
export function CrossReferencesDownload({ compact = false }: { compact?: boolean }) {
  const info = useLiveQuery(async () => (await getCrossReferencesInfo()) ?? null)
  const entry = useLatestManifest()?.crossReferences
  const state = useDownloads()[crossReferencesDownload]
  if (info === undefined) return null

  const download = () => entry && void startCrossReferencesDownload(entry)
  const update = info && entry && entry.textHash !== info.textHash ? entry : undefined
  const detail = info
    ? `${count.format(info.references)} links between verses · ${update ? `Update available · ${formatMegabytes(update.bytes)}` : formatMegabytes(info.bytes)}`
    : entry
      ? `${count.format(entry.references)} links between verses · ${entry.license} · ${formatMegabytes(entry.bytes)}`
      : 'Related verses for every verse, with any Bible'

  async function remove() {
    if (confirm('Remove the cross references from this device? You can download them again.')) await deleteCrossReferences()
  }

  return (
    <div className={compact ? '' : 'border-b border-line'}>
      <div className={`flex items-center justify-between gap-4 ${compact ? 'flex-wrap' : 'min-h-15 py-2'}`}>
        <div>
          {!compact && <p className="font-semibold">Cross references</p>}
          <p className="text-sm text-ink-muted">
            {compact ? 'See related verses across the Bible. Download them once, then use them offline.' : detail}
          </p>
        </div>
        {!state && (
          <div className="flex items-center gap-1">
            {(update || !info) && (
              <button
                type="button"
                onClick={download}
                disabled={!entry}
                aria-label={`${info ? 'Update' : 'Download'} cross references${entry ? `, ${formatMegabytes(entry.bytes)}` : ''}`}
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
                aria-label="Remove cross references from this device"
                className="flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface hover:text-accent"
              >
                <Trash2 className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
      {!info && !entry && !state && (
        <p className="pb-3 text-sm text-ink-muted">Connect to the internet to download them.</p>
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
            onClick={() => dismissFailure(crossReferencesDownload)}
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
              aria-label="Downloading cross references"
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
            onClick={() => cancelDownload(crossReferencesDownload)}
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
