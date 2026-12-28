import type { EntityTable } from 'dexie'
import type { BookId } from '../features/bible/books.ts'
import { db, type BookmarkRecord, type HighlightColor, type HighlightRecord, type NoteRecord, type ReadingProgressRecord } from '../db/database.ts'

/**
 * Two-way sync of highlights, bookmarks, notes and reading positions with the signed-in account
 * (supabase/schema.sql). The device keeps working offline as before; sync only moves changes:
 *
 * 1. Push: records changed here (`dirty`) are sent. The server keeps the later of its row and the
 *    one sent (by `updatedAt`, when the person made the change), so the latest change wins.
 * 2. Pull: rows the server took since this device last looked (by the server's own `synced_at`,
 *    so wrong device clocks don't matter) replace older records here.
 *
 * Records are matched by what they belong to (a verse, or a Bible for reading positions), not by
 * id: two devices that both highlight John 3:16 have one highlight in the account.
 */

export type RemoteTable = 'bible_highlights' | 'bible_bookmarks' | 'bible_notes' | 'bible_reading_progress'

/** A row as the server stores it (snake case, times in milliseconds), without `user_id`. */
export type RemoteRow = Record<string, string | number | null> & {
  updated_at: number
  deleted_at: number | null
  /** When the server took it; only on rows read back. */
  synced_at?: string
}

/** The account's side, so tests can use a pretend one. */
export type SyncRemote = {
  /** Upsert rows (the server ignores any older than what it has). */
  push(table: RemoteTable, rows: RemoteRow[]): Promise<void>
  /** Rows taken at or after `since` (all when null), oldest first, at most `limit`. */
  pull(table: RemoteTable, since: string | null, limit: number): Promise<RemoteRow[]>
}

type LocalRecord = { id: string; updatedAt: number; deletedAt: number | null; dirty?: 1 }

type Spec<L extends LocalRecord> = {
  remote: RemoteTable
  table: EntityTable<L, 'id'>
  /** The local record a row belongs to. */
  find(row: RemoteRow): Promise<L | undefined>
  toRemote(record: L): RemoteRow
  /** A row's own fields, as a local record's. */
  fromRemote(row: RemoteRow): Omit<L, keyof LocalRecord>
}

const verseOf = (row: RemoteRow) => ({ bookId: row.book_id as BookId, chapter: Number(row.chapter), verse: Number(row.verse) })
const verseRow = (record: { bookId: string; chapter: number; verse: number }) => ({ book_id: record.bookId, chapter: record.chapter, verse: record.verse })
const times = (record: LocalRecord) => ({ updated_at: record.updatedAt, deleted_at: record.deletedAt })

function verseSpec<L extends LocalRecord & { bookId: BookId; chapter: number; verse: number }>(
  remote: RemoteTable,
  table: EntityTable<L, 'id'>,
  extra: { toRemote(record: L): Record<string, string>; fromRemote(row: RemoteRow): Record<string, string> },
): Spec<L> {
  return {
    remote,
    table,
    find: (row) => {
      const { bookId, chapter, verse } = verseOf(row)
      return table.where('[bookId+chapter+verse]').equals([bookId, chapter, verse]).first()
    },
    toRemote: (record) => ({ ...verseRow(record), ...extra.toRemote(record), ...times(record) }),
    fromRemote: (row) => ({ ...verseOf(row), ...extra.fromRemote(row) }) as unknown as Omit<L, keyof LocalRecord>,
  }
}

const specs = [
  verseSpec<HighlightRecord>('bible_highlights', db.highlights, {
    toRemote: (record) => ({ color: record.color }),
    fromRemote: (row) => ({ color: row.color as HighlightColor }),
  }),
  verseSpec<BookmarkRecord>('bible_bookmarks', db.bookmarks, { toRemote: () => ({}), fromRemote: () => ({}) }),
  verseSpec<NoteRecord>('bible_notes', db.notes, {
    toRemote: (record) => ({ body: record.body }),
    fromRemote: (row) => ({ body: String(row.body) }),
  }),
  {
    remote: 'bible_reading_progress',
    table: db.readingProgress,
    find: (row) => db.readingProgress.where('translationId').equals(String(row.translation_id)).first(),
    toRemote: (record) => ({ translation_id: record.translationId, ...verseRow(record), ...times(record) }),
    fromRemote: (row) => ({ translationId: String(row.translation_id), ...verseOf(row) }),
  } satisfies Spec<ReadingProgressRecord>,
] as Spec<LocalRecord>[]

const userTables = () => specs.map((spec) => spec.table)

/** Rows asked for at once, and sent at once. */
const pageSize = 1000
/** Rows taken just before the last look may have been committed after it: look a little further back. */
const overlapMs = 10_000

const ownerKey = 'sync.owner'
const cursorKey = (userId: string, table: RemoteTable) => `sync.${userId}.${table}`

/**
 * Make this device's user data the signed-in account's. Data made without an account (no owner
 * yet) is kept and sent to the account (merged). Another account's data is removed first.
 */
export async function claimDevice(userId: string): Promise<void> {
  await db.transaction('rw', [...userTables(), db.settings], async () => {
    const owner = (await db.settings.get(ownerKey))?.value as string | undefined
    if (owner === userId) return
    if (owner) {
      await clearUserData()
    } else {
      for (const table of userTables()) await table.toCollection().modify({ dirty: 1 })
    }
    await db.settings.put({ key: ownerKey, value: userId })
  })
}

/** Signed out: the account's data leaves this device (it stays in the account). */
export async function releaseDevice(): Promise<void> {
  await db.transaction('rw', [...userTables(), db.settings], async () => {
    if (!(await db.settings.get(ownerKey))) return
    await clearUserData()
  })
}

async function clearUserData() {
  for (const table of userTables()) await table.clear()
  await db.settings.where('key').startsWith('sync.').delete()
}

/** Changes made here that the account does not have yet. */
export async function pendingChanges(): Promise<number> {
  let count = 0
  for (const table of userTables()) count += await table.filter((record) => record.dirty === 1).count()
  return count
}

/** One full sync: push every table's changes, then pull what changed elsewhere. */
export async function syncOnce(userId: string, remote: SyncRemote): Promise<void> {
  for (const spec of specs) await push(spec, remote)
  for (const spec of specs) await pull(spec, userId, remote)
}

async function push(spec: Spec<LocalRecord>, remote: SyncRemote) {
  const dirty = await spec.table.filter((record) => record.dirty === 1).toArray()
  for (let start = 0; start < dirty.length; start += pageSize) {
    const batch = dirty.slice(start, start + pageSize)
    await remote.push(spec.remote, batch.map(spec.toRemote))
    // Sent: no longer dirty, unless it changed again meanwhile.
    await db.transaction('rw', spec.table, async () => {
      for (const sent of batch) {
        const now = await spec.table.get(sent.id)
        if (now?.dirty && now.updatedAt === sent.updatedAt) await spec.table.update(sent.id, { dirty: undefined } as never)
      }
    })
  }
}

async function pull(spec: Spec<LocalRecord>, userId: string, remote: SyncRemote) {
  const key = cursorKey(userId, spec.remote)
  const last = (await db.settings.get(key))?.value as string | undefined
  let since = last ? new Date(Date.parse(last) - overlapMs).toISOString() : null
  for (;;) {
    const rows = await remote.pull(spec.remote, since, pageSize)
    if (rows.length === 0) break
    await db.transaction('rw', spec.table, db.settings, async () => {
      for (const row of rows) await apply(spec, row)
      const newest = rows.at(-1)!.synced_at
      if (newest) await db.settings.put({ key, value: newest })
    })
    const next = rows.at(-1)!.synced_at ?? null
    // A short page is the last; a full page that did not move on would repeat forever.
    if (rows.length < pageSize || next === since) break
    since = next
  }
}

/** One row from the account: it replaces the record here if it is newer. */
async function apply(spec: Spec<LocalRecord>, row: RemoteRow) {
  const local = await spec.find(row)
  const fields = { ...spec.fromRemote(row), updatedAt: row.updated_at, deletedAt: row.deleted_at }
  if (!local) {
    // Nothing to add for a removal this device never had.
    if (row.deleted_at === null) await spec.table.add({ ...fields, id: crypto.randomUUID() } as LocalRecord)
  } else if (row.updated_at > local.updatedAt) {
    const { dirty: _dirty, ...kept } = local
    await spec.table.put({ ...kept, ...fields } as LocalRecord)
  } else if (row.updated_at < local.updatedAt && !local.dirty) {
    // Newer here but never sent (the account lost it?): send it again.
    await spec.table.update(local.id, { dirty: 1 } as never)
  }
}
