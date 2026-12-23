import { WifiOff } from 'lucide-react'
import { useOnline } from './use-online'

/** Shown while offline. Reading keeps working; only downloading needs the network. */
export function OfflineBadge() {
  const online = useOnline()
  if (online) return null
  return (
    <p
      role="status"
      className="flex items-center justify-center gap-2 bg-surface px-4 py-2 text-sm text-ink-muted"
    >
      <WifiOff className="size-4 flex-none" strokeWidth={2} aria-hidden="true" />
      Offline. Downloaded Bibles still work.
    </p>
  )
}
