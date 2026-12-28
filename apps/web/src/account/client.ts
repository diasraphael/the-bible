import type { SupabaseClient } from '@supabase/supabase-js'
import { authStorageKey, supabaseAnonKey, supabaseUrl } from './config'

let client: Promise<SupabaseClient> | null = null

/**
 * The connection to Supabase, for accounts and sync. Its code is big, so it is loaded the first
 * time it is needed (a stored session, a sign-in link, the sign-in form), and then shared.
 */
export function loadSupabase(): Promise<SupabaseClient> {
  if (!supabaseUrl || !supabaseAnonKey) return Promise.reject(new Error('Accounts are not set up.'))
  const url = supabaseUrl
  const key = supabaseAnonKey
  client ??= import('@supabase/supabase-js')
    .then(({ createClient }) => createClient(url, key, { auth: { storageKey: authStorageKey } }))
    .catch((error: unknown) => {
      // Offline, say: try again next time.
      client = null
      throw error
    })
  return client
}
