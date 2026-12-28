import { useSyncExternalStore } from 'react'
import { currentAccount, onAccountChange } from '../account/account'
import { loadSupabase } from '../account/client'
import { onUserDataChange } from '../db/user-changes'
import { supabaseRemote } from './supabase-remote'
import { claimDevice, pendingChanges, releaseDevice, syncOnce } from './sync'

/**
 * When to sync, and how it went (for You). While signed in it syncs at once on sign-in, start,
 * coming back online and coming back to the app; a few seconds after each change (reading moves
 * the reading position often, so changes are gathered); and every few minutes while open.
 */
export type SyncStatus =
  | { state: 'off' }
  | { state: 'syncing' }
  | { state: 'synced'; at: number }
  | { state: 'offline' }
  | { state: 'failed'; message: string }

let status: SyncStatus = { state: 'off' }
const listeners = new Set<() => void>()
function setStatus(next: SyncStatus) {
  status = next
  listeners.forEach((listener) => listener())
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => status,
    () => status,
  )
}

/** After a change, wait this long for more before syncing. */
const afterChangeMs = 3000
const everyMs = 5 * 60_000

let timer: ReturnType<typeof setTimeout> | undefined
let running: Promise<void> | null = null
let again = false
/** The account the device data was last made to match, so a sign-in claims the device once. */
let claimedFor: string | null = null

function signedInUser() {
  const account = currentAccount()
  return account.status === 'signedIn' ? account.user : null
}

/** Sync after `delay` ms, unless one is already due sooner. */
export function syncSoon(delay = 0) {
  if (!signedInUser()) return
  if (timer !== undefined && delay > 0) return
  clearTimeout(timer)
  timer = setTimeout(() => {
    timer = undefined
    void syncNow()
  }, delay)
}

/** Sync now; a request while one runs makes it run once more after. */
export function syncNow(): Promise<void> {
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    do {
      again = false
      const user = signedInUser()
      if (!user) break
      if (!navigator.onLine) {
        setStatus({ state: 'offline' })
        break
      }
      setStatus({ state: 'syncing' })
      try {
        if (claimedFor !== user.id) {
          await claimDevice(user.id)
          claimedFor = user.id
        }
        await syncOnce(user.id, supabaseRemote(await loadSupabase(), user.id))
        setStatus({ state: 'synced', at: Date.now() })
      } catch (error) {
        setStatus(navigator.onLine ? { state: 'failed', message: error instanceof Error ? error.message : String(error) } : { state: 'offline' })
      }
    } while (again)
  })().finally(() => {
    running = null
  })
  return running
}

/** Changes not yet in the account, to warn before signing out. */
export { pendingChanges }

let started = false

/** Follow the account and the user's changes. The app calls this once when it starts. */
export function startSync() {
  if (started) return
  started = true
  const onAccount = () => {
    const account = currentAccount()
    if (account.status === 'signedIn') {
      syncSoon(0)
    } else if (account.status === 'signedOut') {
      claimedFor = null
      clearTimeout(timer)
      timer = undefined
      setStatus({ state: 'off' })
      // Only once signed out for certain (no session kept): the data stays in the account.
      void releaseDevice()
    }
  }
  onAccountChange(onAccount)
  onAccount()
  onUserDataChange(() => syncSoon(afterChangeMs))
  addEventListener('online', () => syncSoon(0))
  addEventListener('offline', () => signedInUser() && setStatus({ state: 'offline' }))
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncSoon(0)
  })
  setInterval(() => {
    if (document.visibilityState === 'visible') syncSoon(0)
  }, everyMs)
}
