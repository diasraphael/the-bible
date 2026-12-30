import { useLiveQuery } from 'dexie-react-hooks'
import { RotateCw, X } from 'lucide-react'
import { getSetting, setSetting } from '../../db/user-store'
import { startDownload, useDownloads } from './download-manager'
import { formatMegabytes } from './format'
import { useLatestManifest, useTranslationUpdates } from './use-manifest'

const dismissedKey = 'dismissedUpdates'

/**
 * On Today: a downloaded Bible has a corrected text. Update downloads it again (highlights,
 * bookmarks and notes are not tied to a translation, so they stay). Dismissing hides it until
 * the text changes again; the Update button in Profile → Bibles stays.
 */
export function UpdateNotice() {
  const manifest = useLatestManifest()
  const downloads = useDownloads()
  const dismissed = useLiveQuery(() => getSetting<string[]>(dismissedKey, []))
  const updates = useTranslationUpdates().filter(({ entry }) => !dismissed?.includes(`${entry.id}:${entry.textHash}`))
  if (!manifest || !dismissed || updates.length === 0) return null

  const names = updates.map(({ record }) => record.abbreviation).join(', ')
  const bytes = updates.reduce((sum, { entry }) => sum + entry.bytes, 0)
  const states = updates.map(({ entry }) => downloads[entry.id])
  const busy = states.find((state) => state?.status === 'downloading')
  const failed = states.find((state) => state?.status === 'failed')

  function update() {
    for (const { entry } of updates) void startDownload(entry, manifest!.generatedFrom)
  }

  function dismiss() {
    void setSetting(dismissedKey, [...dismissed!, ...updates.map(({ entry }) => `${entry.id}:${entry.textHash}`)])
  }

  return (
    <section aria-label="Bible update" className="flex items-center gap-3 rounded-[1.375rem] border border-line px-5 py-3.5">
      <p className="flex-1 text-sm" role="status">
        {busy?.status === 'downloading'
          ? `Updating ${names}… ${formatMegabytes(busy.received)} of ${formatMegabytes(busy.total)}`
          : failed?.status === 'failed'
            ? `Couldn't update ${names}. ${failed.message}`
            : `A corrected text of ${names} is ready (${formatMegabytes(bytes)}).`}
      </p>
      {!busy && (
        <>
          <button
            type="button"
            onClick={update}
            className="flex h-11 flex-none items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-on-accent hover:bg-accent-hover"
          >
            <RotateCw className="size-4.5" strokeWidth={2} aria-hidden="true" />
            {failed ? 'Try again' : 'Update'}
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Not now"
            className="flex size-11 flex-none items-center justify-center rounded-full text-ink-muted hover:bg-surface"
          >
            <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </>
      )}
    </section>
  )
}
