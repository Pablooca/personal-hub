/** Last things opened from the search. Only what they are: their name is looked up when shown. */
import type { Target } from './agenda.ts'

const KEY = 'ph-search-recent'
export const RECENTS = 6
/** Some more are kept: what has been deleted isn't shown, and may come back with «Deshacer». */
const KEPT = 12

export function parseRecents(raw: string | null): Target[] {
  try {
    const list = JSON.parse(raw ?? '[]') as unknown
    if (!Array.isArray(list)) return []
    return list.filter((t): t is Target => typeof t === 'object' && t !== null && typeof (t as Target).kind === 'string' && typeof (t as Target).id === 'string').slice(0, KEPT)
  } catch {
    return []
  }
}
export const withRecent = (list: readonly Target[], t: Target): Target[] => [{ kind: t.kind, id: t.id } as Target, ...list.filter((x) => x.kind !== t.kind || x.id !== t.id)].slice(0, KEPT)

export function readRecents(): Target[] {
  try {
    return parseRecents(localStorage.getItem(KEY))
  } catch {
    return []
  }
}
export function saveRecent(t: Target) {
  try {
    localStorage.setItem(KEY, JSON.stringify(withRecent(readRecents(), t)))
  } catch {
    /* private mode */
  }
}
