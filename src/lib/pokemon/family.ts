/** Deck version trees ("Cocinada 1 → Cocinada 2 → …"). Pure. */
import type { TcgDeck } from '../types'

type D = Pick<TcgDeck, 'id' | 'parent_id' | 'version' | 'created_at'>

/** First ancestor of a deck (itself when it has no parent). Cycles are cut. */
export function rootOf<T extends D>(decks: readonly T[], id: string): T | undefined {
  const byId = new Map(decks.map((d) => [d.id, d]))
  let cur = byId.get(id)
  const seen = new Set<string>()
  while (cur?.parent_id && byId.has(cur.parent_id) && !seen.has(cur.id)) {
    seen.add(cur.id)
    cur = byId.get(cur.parent_id)
  }
  return cur
}

/** Every deck of the same family as `id`, oldest version first. */
export function familyOf<T extends D>(decks: readonly T[], id: string): T[] {
  const root = rootOf(decks, id)
  if (!root) return []
  return decks.filter((d) => rootOf(decks, d.id)?.id === root.id).sort((a, b) => (a.version ?? 1) - (b.version ?? 1) || a.created_at.localeCompare(b.created_at))
}

/** Families: groups of decks sharing a root, each sorted by version. Single decks are families of one. */
export function families<T extends D>(decks: readonly T[]): T[][] {
  const groups = new Map<string, T[]>()
  for (const d of decks) {
    const r = rootOf(decks, d.id)!.id
    groups.set(r, [...(groups.get(r) ?? []), d])
  }
  return [...groups.values()].map((g) => g.sort((a, b) => (a.version ?? 1) - (b.version ?? 1) || a.created_at.localeCompare(b.created_at)))
}

/** Version number for a new child of `parentId`: one more than the highest in the family. */
export function nextVersion<T extends D>(decks: readonly T[], parentId: string): number {
  return Math.max(1, ...familyOf(decks, parentId).map((d) => d.version ?? 1)) + 1
}

/** "v2" or '' when the deck is not versioned. */
export const versionTag = (d: Pick<TcgDeck, 'version'>) => (d.version ? `v${d.version}` : '')
