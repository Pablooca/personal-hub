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

/** Ids of `id` and all its descendants under `parentOf` (they cannot be its parent: that would be a loop). */
export function descendants(parentOf: ReadonlyMap<string, string | null>, id: string): Set<string> {
  const out = new Set([id])
  let grew = true
  while (grew) {
    grew = false
    for (const [child, parent] of parentOf) if (parent && out.has(parent) && !out.has(child)) (out.add(child), (grew = true))
  }
  return out
}

/**
 * Parent and version of every deck from a parent map: each family is numbered v1, v2… walking from the
 * original (oldest first among siblings); decks alone keep no version.
 */
export function renumber<T extends Pick<TcgDeck, 'id' | 'created_at'>>(decks: readonly T[], parentOf: ReadonlyMap<string, string | null>): Map<string, { parent_id: string | null; version: number | null }> {
  const ids = new Set(decks.map((d) => d.id))
  const parent = (id: string) => {
    const p = parentOf.get(id) ?? null
    return p && ids.has(p) && p !== id ? p : null
  }
  const order = [...decks].sort((a, b) => a.created_at.localeCompare(b.created_at))
  const out = new Map<string, { parent_id: string | null; version: number | null }>()
  for (const root of order.filter((d) => !parent(d.id))) {
    const fam: string[] = []
    const queue = [root.id]
    while (queue.length) {
      const id = queue.shift()!
      fam.push(id)
      queue.push(...order.filter((d) => parent(d.id) === id && !fam.includes(d.id)).map((d) => d.id))
    }
    fam.forEach((id, i) => out.set(id, { parent_id: parent(id), version: fam.length > 1 ? i + 1 : null }))
  }
  // Anything left is in a loop: cut it loose.
  for (const d of decks) if (!out.has(d.id)) out.set(d.id, { parent_id: null, version: null })
  return out
}
