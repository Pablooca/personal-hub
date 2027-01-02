import type { Dataset, TableName } from '../lib/types'
import { TABLES, cascadeRemove } from './dataset.ts'

/**
 * Undoing one optimistic change without touching anything else: meanwhile other rows,
 * or other fields of the same row, may have been edited here or on another device.
 */

type Row = Record<string, unknown> & { id: string }
const rowsOf = (d: Dataset, t: TableName) => d[t] as unknown as Row[]

/** `row` with the fields of `patch` back as they were in `before`, except those changed again since. */
export function revertPatch<T extends object>(row: T, before: object, patch: object): T {
  const out = { ...row } as Record<string, unknown>
  const old = before as Record<string, unknown>
  for (const [k, v] of Object.entries(patch)) {
    if (!Object.is(out[k], v)) continue
    if (k in old) out[k] = old[k]
    else delete out[k]
  }
  return out as T
}

/** Takes back `patch` from the given rows of a table. `before` is the data just before applying it. */
export function revertRows(now: Dataset, before: Dataset, table: TableName, ids: Set<string>, patch: object): Dataset {
  const old = new Map(rowsOf(before, table).map((r) => [r.id, r]))
  return { ...now, [table]: rowsOf(now, table).map((r) => (ids.has(r.id) && old.has(r.id) ? revertPatch(r, old.get(r.id)!, patch) : r)) }
}

/**
 * Brings back what removing `ids` took away: the rows, their children, and the links other rows had to them.
 * `touched` are those rows as they end up, by table.
 */
export function restoreRemoved(now: Dataset, before: Dataset, table: TableName, ids: Set<string>): { data: Dataset; touched: [TableName, Row[]][] } {
  const after = cascadeRemove(before, table, ids)
  const data = { ...now } as unknown as Record<TableName, Row[]>
  const touched: [TableName, Row[]][] = []
  for (const t of TABLES) {
    if (rowsOf(after, t) === rowsOf(before, t)) continue
    const left = new Map(rowsOf(after, t).map((r) => [r.id, r]))
    const present = new Set(rowsOf(now, t).map((r) => r.id))
    const links = new Map<string, [Row, Row]>()
    // Each missing row goes back behind the one it followed.
    const behind = new Map<string | null, Row[]>()
    const back: Row[] = []
    let anchor: string | null = null
    for (const r of rowsOf(before, t)) {
      const cut = left.get(r.id)
      if (cut && cut !== r) links.set(r.id, [r, cut])
      if (present.has(r.id)) anchor = r.id
      else if (!cut) {
        behind.set(anchor, [...(behind.get(anchor) ?? []), r])
        back.push(r)
      }
    }
    if (!back.length && !links.size) continue
    const relinked: Row[] = []
    data[t] = [
      ...(behind.get(null) ?? []),
      ...rowsOf(now, t).flatMap((r) => {
        const link = links.get(r.id)
        let row = r
        if (link) {
          const [was, cut] = link
          const cleared = Object.fromEntries(Object.entries(cut).filter(([k, v]) => !Object.is(v, was[k])))
          row = revertPatch(r, was, cleared)
          relinked.push(row)
        }
        return [row, ...(behind.get(r.id) ?? [])]
      }),
    ]
    touched.push([t, [...back, ...relinked]])
  }
  return { data: data as unknown as Dataset, touched }
}
