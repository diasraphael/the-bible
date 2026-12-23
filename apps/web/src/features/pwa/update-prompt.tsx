import { useRegisterSW } from 'virtual:pwa-register/react'

/**
 * Registers the service worker, which keeps the app itself on the device so it opens offline.
 * Tells the user once it is ready, and offers a reload when a new version has been downloaded.
 */
export function UpdatePrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  if (!offlineReady && !needRefresh) return null
  const close = () => {
    setOfflineReady(false)
    setNeedRefresh(false)
  }
  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-24 z-30 mx-auto flex max-w-md items-center gap-3 rounded-lg border border-line bg-canvas p-3 ps-4 shadow-xl md:bottom-6"
    >
      <p className="flex-1 text-sm">
        {needRefresh ? 'A new version of the app is ready.' : 'The app is ready to work offline.'}
      </p>
      {needRefresh && (
        <button
          type="button"
          onClick={() => void updateServiceWorker(true)}
          className="h-11 rounded-full bg-accent px-4 text-sm font-semibold text-on-accent hover:bg-accent-hover"
        >
          Reload
        </button>
      )}
      <button
        type="button"
        onClick={close}
        className="h-11 rounded-full px-4 text-sm font-semibold text-ink-muted hover:bg-surface"
      >
        {needRefresh ? 'Later' : 'OK'}
      </button>
    </div>
  )
}
