/**
 * Preferences shared by every device. Each one still lives in localStorage, where its screen reads it, and
 * `planSettings` decides what to copy to the `user_settings` table and what to bring from it. Pure.
 *
 * It never takes anything away by itself: with two different values and no record that they were ever the
 * same, both stay as they are until the user changes one.
 */
import type { UserSetting } from './types'

/** Kept out on purpose: what belongs to one screen, caches, queues, and the personal data of the deck list. */
export const SYNCED_SETTINGS = [
  'ph-mobile-bar',
  'ph-calendar-hidden',
  'ph-holiday-rules-v2',
  'ph-card-defaults',
  'ph-cp-target',
  'ph-ptcgl-player',
  'ph-bham-deck',
  'ph-bham-family',
  'ph-bham-reasons',
] as const
/** One per tournament: `ph-win-rate:<id>`. */
const SYNCED_PREFIXES = ['ph-win-rate:']
/** Lists where two different values are joined instead of picking one. */
const JOINED = new Set<string>(['ph-bham-reasons'])
const MAX = 20_000

export const isSynced = (key: string) => (SYNCED_SETTINGS as readonly string[]).includes(key) || SYNCED_PREFIXES.some((p) => key.startsWith(p))

/** What this device remembers between runs. */
export interface SyncState {
  /** Value that device and server had in common the last time. */
  same: Record<string, string | null>
  /** Value this device had when it was first seen to differ from the server. */
  held: Record<string, string>
}
export const emptySync = (): SyncState => ({ same: {}, held: {} })

export interface SettingsPlan {
  /** To write in this device (null = remove). */
  adopt: { key: string; value: string | null }[]
  /** To write in the server; without `id` it is a new row. */
  push: { key: string; value: string | null; id?: string }[]
  /** The state once `adopt` is written. Each pushed key goes to `same` when its write succeeds. */
  state: SyncState
}

const join = (a: string, b: string): string | null => {
  try {
    const [x, y] = [JSON.parse(a), JSON.parse(b)] as unknown[]
    return Array.isArray(x) && Array.isArray(y) ? JSON.stringify([...new Set([...x, ...y])]) : null
  } catch {
    return null
  }
}

/** One row per key. Two devices may have created it at once: all of them settle on the oldest. */
export function settingRows(rows: readonly UserSetting[]): Map<string, UserSetting> {
  const out = new Map<string, UserSetting>()
  for (const r of rows) {
    const old = out.get(r.key)
    if (!old || Date.parse(r.created_at) < Date.parse(old.created_at) || (Date.parse(r.created_at) === Date.parse(old.created_at) && r.id < old.id)) out.set(r.key, r)
  }
  return out
}

export function planSettings(local: ReadonlyMap<string, string>, rows: readonly UserSetting[], state: SyncState): SettingsPlan {
  const server = settingRows(rows)
  const plan: SettingsPlan = { adopt: [], push: [], state: { same: { ...state.same }, held: { ...state.held } } }
  const { same, held } = plan.state
  const agree = (key: string, value: string | null) => {
    same[key] = value
    delete held[key]
  }
  for (const key of new Set([...local.keys(), ...server.keys(), ...Object.keys(state.same)])) {
    if (!isSynced(key)) continue
    const mine = local.get(key) ?? null
    const row = server.get(key)
    if (mine !== null && mine.length > MAX) continue
    if (!row) {
      if (mine !== null) plan.push.push({ key, value: mine })
      continue
    }
    const theirs = row.value
    if (mine === theirs) {
      agree(key, mine)
      continue
    }
    const known = key in same
    if (known && same[key] === mine) {
      // Changed on another device.
      plan.adopt.push({ key, value: theirs })
      agree(key, theirs)
    } else if (known && same[key] === theirs) plan.push.push({ key, value: mine, id: row.id })
    else if (mine === null) {
      plan.adopt.push({ key, value: theirs })
      agree(key, theirs)
    } else if (theirs !== null && JOINED.has(key) && join(theirs, mine) !== null) {
      const all = join(theirs, mine)!
      if (all !== mine) plan.adopt.push({ key, value: all })
      if (all !== theirs) plan.push.push({ key, value: all, id: row.id })
      else agree(key, all)
    } else if (known || (key in held && held[key] !== mine)) plan.push.push({ key, value: mine, id: row.id })
    else held[key] = mine
  }
  return plan
}
