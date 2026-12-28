import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../db/database.ts'
import { getHighlight, getLastReadingProgress, getNote, listBookmarks, removeBookmark, saveBookmark, saveHighlight, saveNote, saveReadingProgress } from '../db/user-store.ts'
import { claimDevice, pendingChanges, releaseDevice, syncOnce, type RemoteRow, type RemoteTable, type SyncRemote } from './sync.ts'

/** The server as supabase/schema.sql makes it: one row per key, the later change kept, a server time on each kept row. */
function fakeServer() {
  const tables = new Map<RemoteTable, Map<string, RemoteRow>>()
  let clock = Date.parse('2026-01-01T00:00:00Z')
  const keyOf = (table: RemoteTable, row: RemoteRow) =>
    table === 'bible_reading_progress' ? String(row.translation_id) : `${row.book_id} ${row.chapter}:${row.verse}`
  const remote: SyncRemote = {
    async push(table, rows) {
      const stored = tables.get(table) ?? new Map<string, RemoteRow>()
      tables.set(table, stored)
      for (const row of rows) {
        const existing = stored.get(keyOf(table, row))
        if (existing && row.updated_at < existing.updated_at) continue
        stored.set(keyOf(table, row), { ...row, synced_at: new Date((clock += 1000)).toISOString() })
      }
    },
    async pull(table, since, limit) {
      return [...(tables.get(table)?.values() ?? [])]
        .filter((row) => !since || row.synced_at! >= since)
        .sort((a, b) => a.synced_at!.localeCompare(b.synced_at!))
        .slice(0, limit)
    },
  }
  return { remote, rows: (table: RemoteTable) => [...(tables.get(table)?.values() ?? [])] }
}

const john316 = { bookId: 'JHN', chapter: 3, verse: 16 } as const
const genesis1 = { bookId: 'GEN', chapter: 1, verse: 1 } as const

/** A fresh device: nothing stored yet. */
async function newDevice() {
  await db.delete()
  await db.open()
}

let now = Date.parse('2026-06-01T00:00:00Z')
beforeEach(async () => {
  vi.spyOn(Date, 'now').mockImplementation(() => (now += 10))
  await newDevice()
})
afterEach(() => {
  vi.restoreAllMocks()
})

describe('sync', () => {
  it('sends this device’s changes, and another device signed in to the account gets them', async () => {
    const server = fakeServer()
    await claimDevice('ann')
    await saveHighlight(john316, 'green')
    await saveBookmark(genesis1)
    await saveNote(john316, 'God so loved')
    await saveReadingProgress('kjv', john316)
    expect(await pendingChanges()).toBe(4)
    await syncOnce('ann', server.remote)
    expect(await pendingChanges()).toBe(0)
    expect(server.rows('bible_highlights')).toMatchObject([{ book_id: 'JHN', chapter: 3, verse: 16, color: 'green', deleted_at: null }])
    expect(server.rows('bible_reading_progress')).toMatchObject([{ translation_id: 'kjv', book_id: 'JHN' }])

    await newDevice()
    await claimDevice('ann')
    await syncOnce('ann', server.remote)
    expect((await getHighlight(john316))?.color).toBe('green')
    expect((await getNote(john316))?.body).toBe('God so loved')
    expect(await listBookmarks()).toMatchObject([genesis1])
    expect(await getLastReadingProgress()).toMatchObject({ translationId: 'kjv', ...john316 })
    expect(await pendingChanges()).toBe(0)
  })

  it('takes a later change from the account, and keeps a later one made here', async () => {
    const server = fakeServer()
    await claimDevice('ann')
    await saveHighlight(john316, 'yellow')
    await saveHighlight(genesis1, 'yellow')
    await syncOnce('ann', server.remote)
    const [john, genesis] = ['JHN', 'GEN'].map((book) => server.rows('bible_highlights').find((row) => row.book_id === book)!)

    // Another device changed John 3:16 later; this one changed Genesis 1:1 later still.
    await server.remote.push('bible_highlights', [{ ...john, color: 'blue', updated_at: john.updated_at + 1000 }])
    await saveHighlight(genesis1, 'pink')
    // And an old change arriving late loses.
    await server.remote.push('bible_highlights', [{ ...genesis, color: 'green', updated_at: genesis.updated_at + 1 }])
    await syncOnce('ann', server.remote)

    expect((await getHighlight(john316))?.color).toBe('blue')
    expect((await getHighlight(genesis1))?.color).toBe('pink')
    expect(server.rows('bible_highlights').find((row) => row.book_id === 'GEN')?.color).toBe('pink')
  })

  it('carries a removal to other devices', async () => {
    const server = fakeServer()
    await claimDevice('ann')
    await saveBookmark(john316)
    await syncOnce('ann', server.remote)
    await newDevice()
    await claimDevice('ann')
    await syncOnce('ann', server.remote)
    expect(await listBookmarks()).toHaveLength(1)

    // Removed on the first device.
    const row = server.rows('bible_bookmarks')[0]!
    await server.remote.push('bible_bookmarks', [{ ...row, updated_at: row.updated_at + 1000, deleted_at: row.updated_at + 1000 }])
    await syncOnce('ann', server.remote)
    expect(await listBookmarks()).toEqual([])

    // Bookmarked again here: the same row comes back to life.
    await saveBookmark(john316)
    await syncOnce('ann', server.remote)
    expect(server.rows('bible_bookmarks')).toMatchObject([{ deleted_at: null }])
    await removeBookmark(john316)
    await syncOnce('ann', server.remote)
    expect(server.rows('bible_bookmarks')[0]!.deleted_at).not.toBeNull()
  })

  it('on first sign-in, adds what this device had to the account', async () => {
    const server = fakeServer()
    await server.remote.push('bible_notes', [{ book_id: 'GEN', chapter: 1, verse: 1, body: 'From my phone', updated_at: 1, deleted_at: null }])
    await saveHighlight(john316, 'yellow')
    await saveNote(john316, 'From this laptop, before signing in')

    await claimDevice('ann')
    await syncOnce('ann', server.remote)
    expect(server.rows('bible_highlights')).toHaveLength(1)
    expect(server.rows('bible_notes').map((row) => row.body).sort()).toEqual(['From my phone', 'From this laptop, before signing in'])
    expect((await getNote(genesis1))?.body).toBe('From my phone')
  })

  it('removes the account’s data from the device on sign-out, and another account starts clean', async () => {
    const server = fakeServer()
    await claimDevice('ann')
    await saveHighlight(john316, 'yellow')
    await syncOnce('ann', server.remote)

    await releaseDevice()
    expect(await getHighlight(john316)).toBeUndefined()
    // Signed out, and never signed in here: nothing to remove.
    await saveBookmark(genesis1)
    await releaseDevice()
    expect(await listBookmarks()).toHaveLength(1)

    // Ben signs in on a device that still has Ann's data (signed out while the app was closed).
    await claimDevice('ann')
    await claimDevice('ben')
    expect(await listBookmarks()).toEqual([])
    expect(await pendingChanges()).toBe(0)
  })

  it('keeps a change made while sending as not yet sent', async () => {
    const server = fakeServer()
    await claimDevice('ann')
    await saveNote(john316, 'First')
    const push = server.remote.push
    server.remote.push = async (table, rows) => {
      await push(table, rows)
      if (table === 'bible_notes') await saveNote(john316, 'Second, while the first was sending')
    }
    await syncOnce('ann', server.remote)
    expect(await pendingChanges()).toBe(1)
    server.remote.push = push
    await syncOnce('ann', server.remote)
    expect(server.rows('bible_notes')[0]!.body).toBe('Second, while the first was sending')
  })
})
