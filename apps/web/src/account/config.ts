/**
 * Accounts are shared with the user's other apps (Roots first): the same Supabase project, so the
 * same people (Supabase's `auth.users`), and no users table of our own. Without the project's
 * address and key in the build, nobody can sign in and everything stays on the device, as before.
 * Both values are public by design: row-level security (supabase/schema.sql) keeps data private.
 */
export const supabaseUrl: string | undefined = import.meta.env.VITE_SUPABASE_URL
export const supabaseAnonKey: string | undefined = import.meta.env.VITE_SUPABASE_ANON_KEY
export const accountsAvailable = Boolean(supabaseUrl && supabaseAnonKey)

/**
 * Where the session is kept in the browser. The same slot as Roots: the apps share the
 * diasraphael.github.io origin, so signing in (or out) in one signs in (or out) in all of them.
 */
export const authStorageKey = 'roots.auth'

/** Whether a session is kept in this browser: false means signed out, without loading Supabase. */
export function hasStoredSession(): boolean {
  try {
    return localStorage.getItem(authStorageKey) !== null
  } catch {
    return false
  }
}

/** Whether this browser could be signed in: a stored session, or a sign-in link just opened. */
export function mightBeSignedIn(): boolean {
  return hasStoredSession() || location.hash.includes('access_token=')
}
