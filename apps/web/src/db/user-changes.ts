/**
 * Announces changes to user data (highlights, bookmarks, notes, reading position), so sync can
 * send them to the account. Kept apart from sync, which needs the database but not the other way round.
 */
const listeners = new Set<() => void>()

export function userDataChanged() {
  listeners.forEach((listener) => listener())
}

export function onUserDataChange(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
