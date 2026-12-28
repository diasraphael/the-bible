import type { Session } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'
import { loadSupabase } from './client'
import { accountsAvailable, authStorageKey, hasStoredSession, mightBeSignedIn } from './config'
import { alreadyHasAccount, describeSignInError, isConnectionError } from './sign-in-errors'

export type AccountUser = { id: string; email: string }

/**
 * Who is signed in. `unavailable`: this build has no account service. `loading`: finding out.
 * `signedOut` is only ever certain (no session kept in the browser), so a session that cannot be
 * renewed offline still counts as signed in, and nothing is cleared by mistake.
 */
export type AccountState =
  | { status: 'unavailable' }
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: AccountUser }

let state: AccountState = !accountsAvailable ? { status: 'unavailable' } : mightBeSignedIn() ? { status: 'loading' } : { status: 'signedOut' }
const listeners = new Set<() => void>()
let started = false

function set(next: AccountState) {
  const same =
    next.status === state.status && (next.status !== 'signedIn' || (state.status === 'signedIn' && next.user.id === state.user.id && next.user.email === state.user.email))
  if (same) return
  state = next
  listeners.forEach((listener) => listener())
}

const userOf = (session: Session | null): AccountUser | null => (session ? { id: session.user.id, email: session.user.email ?? '' } : null)

/** The session kept in the browser, read without asking anyone (for offline starts). */
function rememberedUser(): AccountUser | null {
  try {
    const session = JSON.parse(localStorage.getItem(authStorageKey) ?? 'null') as Session | null
    return userOf(session)
  } catch {
    return null
  }
}

/**
 * Find out who is signed in, and follow sign-ins and sign-outs (here, in another tab, or in
 * another of the user's apps, which share the session). The app calls this once when it starts.
 * Supabase is only loaded when this browser could be signed in.
 */
export function startAccount() {
  if (started || !accountsAvailable) return
  started = true
  if (mightBeSignedIn()) void connect()
  // Another tab or app signing in or out changes the shared session.
  addEventListener('storage', (event) => {
    if (event.key !== authStorageKey) return
    if (event.newValue === null) set({ status: 'signedOut' })
    else void connect()
  })
}

let connecting: Promise<void> | null = null

/** Load Supabase, read the session (finishing a sign-in from an emailed link) and listen for changes. */
function connect(): Promise<void> {
  connecting ??= (async () => {
    try {
      const supabase = await loadSupabase()
      supabase.auth.onAuthStateChange((_event, session) => {
        const user = userOf(session)
        if (user) set({ status: 'signedIn', user })
        else if (!hasStoredSession()) set({ status: 'signedOut' })
      })
      const { data, error } = await supabase.auth.getSession()
      const user = userOf(data.session) ?? (error && isConnectionError(error) ? rememberedUser() : null)
      // A session still kept here (the service unreachable) counts as signed in.
      const signedIn = user ?? (hasStoredSession() ? rememberedUser() : null)
      set(signedIn ? { status: 'signedIn', user: signedIn } : { status: 'signedOut' })
    } catch {
      // Offline before Supabase's code was ever loaded: go by the session kept here.
      const user = rememberedUser()
      set(user ? { status: 'signedIn', user } : { status: 'signedOut' })
      connecting = null
    }
  })()
  return connecting
}

export function useAccount(): AccountState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => state,
    () => state,
  )
}

/** The account state outside React (sync). */
export function currentAccount(): AccountState {
  return state
}

export function onAccountChange(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Where an emailed link brings the person back to: You, where the account is. */
function returnAddress(): string {
  return new URL(`${import.meta.env.BASE_URL}you`, location.origin).href
}

const offline = 'Could not reach the sign-in service. Check your connection and try again.'

/** Sign in with email and password. Resolves to an error message, or null. */
export async function signInWithPassword(email: string, password: string): Promise<string | null> {
  try {
    const supabase = await loadSupabase()
    void connect()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error ? describeSignInError(error) : null
  } catch {
    return offline
  }
}

/** Email a link that signs in whoever opens it. Resolves to an error message, or null. */
export async function sendSignInLink(email: string): Promise<string | null> {
  try {
    const supabase = await loadSupabase()
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: returnAddress() } })
    return error ? describeSignInError(error) : null
  } catch {
    return offline
  }
}

/** Make an account. With email confirmation on, it can only sign in after the emailed link. */
export async function signUp(email: string, password: string): Promise<{ error: string | null; needsConfirmation: boolean }> {
  try {
    const supabase = await loadSupabase()
    void connect()
    const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: returnAddress() } })
    if (error) return { error: describeSignInError(error), needsConfirmation: false }
    // An email that already has an account comes back as a user with no identities.
    if (data.user?.identities?.length === 0) return { error: alreadyHasAccount, needsConfirmation: false }
    return { error: null, needsConfirmation: data.session === null }
  } catch {
    return { error: offline, needsConfirmation: false }
  }
}

/** Sign out of this browser (all the apps sharing the session here), not other devices. */
export async function signOut(): Promise<void> {
  try {
    const supabase = await loadSupabase()
    await supabase.auth.signOut({ scope: 'local' })
  } catch {
    try {
      localStorage.removeItem(authStorageKey)
    } catch {
      // Nothing more to do.
    }
  }
  set({ status: 'signedOut' })
}
