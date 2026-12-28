import type { SupabaseClient } from '@supabase/supabase-js'
import type { RemoteTable, SyncRemote } from './sync.ts'

/** The columns that make a row unique, for upserts (the primary key). */
const keys: Record<RemoteTable, string> = {
  bible_highlights: 'user_id,book_id,chapter,verse',
  bible_bookmarks: 'user_id,book_id,chapter,verse',
  bible_notes: 'user_id,book_id,chapter,verse',
  bible_reading_progress: 'user_id,translation_id',
}

/** The account's tables in Supabase. Row-level security limits every read and write to `userId`'s rows. */
export function supabaseRemote(supabase: SupabaseClient, userId: string): SyncRemote {
  return {
    async push(table, rows) {
      const { error } = await supabase.from(table).upsert(
        rows.map((row) => ({ ...row, user_id: userId })),
        { onConflict: keys[table] },
      )
      if (error) throw new Error(error.message)
    },
    async pull(table, since, limit) {
      let query = supabase.from(table).select('*').eq('user_id', userId)
      if (since) query = query.gte('synced_at', since)
      const { data, error } = await query.order('synced_at').limit(limit)
      if (error) throw new Error(error.message)
      return data.map(({ user_id: _user, ...row }) => row)
    },
  }
}
