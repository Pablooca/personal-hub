import type { MetaFile, Record3 } from '../../../lib/pokemon/meta'
import type { Match } from '../../../lib/pokemon/stats'
import type { MatchFormat } from '../../../lib/types'
import { ARCHETYPE, META } from '../data'

/** The regional is BO3: a BO1 result says about half as much about a matchup. */
export const BO1_WEIGHT = 0.5
export const BIRMINGHAM_DAY1 = '2027-01-30'
export const DECK_LOCK = '2027-01-03'
export const LIST_LOCK = '2027-01-24'

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, "'").trim()

/** Labs archetype of an opponent, from the app archetype (by name) or the custom deck name. */
export function labsIdOf(meta: MetaFile, r: Pick<Match['r'], 'opponent_archetype' | 'opponent_deck_name'>): string | null {
  const byName = new Map(meta.decks.map((d) => [fold(d.name), d.id]))
  if (meta.decks.some((d) => d.id === r.opponent_archetype)) return r.opponent_archetype
  if (r.opponent_archetype && r.opponent_archetype !== 'other') {
    const a = ARCHETYPE.get(r.opponent_archetype)
    if (a) return byName.get(fold(a.name)) ?? null
  }
  return r.opponent_deck_name ? (byName.get(fold(r.opponent_deck_name)) ?? null) : null
}

/** How a Labs archetype is stored in a match: the app archetype when it exists, else a custom deck. */
export function rivalFields(d: { id: string; name: string; icons: string[] }): { opponent_archetype: string; opponent_icons: string[]; opponent_deck_name: string } {
  const app = META.archetypes.find((a) => fold(a.name) === fold(d.name))
  return app ? { opponent_archetype: app.id, opponent_icons: app.icons, opponent_deck_name: '' } : { opponent_archetype: 'other', opponent_icons: d.icons, opponent_deck_name: d.name }
}

export interface Personal {
  /** Weighted results per Labs archetype (BO1 = BO1_WEIGHT). */
  byRival: Map<string, Record3>
  bo1: Record3
  bo3: Record3
  games: number
}

/** My results with some decks, per rival archetype. */
export function personal(meta: MetaFile, ms: Match[], deckIds: ReadonlySet<string>): Personal {
  const byRival = new Map<string, Record3>()
  const bo1 = { w: 0, t: 0, l: 0 }
  const bo3 = { w: 0, t: 0, l: 0 }
  let games = 0
  for (const m of ms) {
    if (m.t.game !== 'tcg' || !m.t.deck_id || !deckIds.has(m.t.deck_id)) continue
    const res = m.r.result === 'win' ? 'w' : m.r.result === 'loss' ? 'l' : m.r.result === 'tie' ? 't' : null
    if (!res) continue
    games++
    ;(m.format === 'bo1' ? bo1 : bo3)[res]++
    const id = labsIdOf(meta, m.r)
    if (!id) continue
    const rec = byRival.get(id) ?? { w: 0, t: 0, l: 0 }
    rec[res] += m.format === 'bo1' ? BO1_WEIGHT : 1
    byRival.set(id, rec)
  }
  return { byRival, bo1, bo3, games }
}

export const rec3Text = (r: Record3) => `${r.w}-${r.l}${r.t ? `-${r.t}` : ''}`
export const pct = (v: number, digits = 1) => `${v.toLocaleString('es-ES', { maximumFractionDigits: digits, minimumFractionDigits: digits })} %`

/** BO1 from Monday to Friday, BO3 at the weekend (the user's usual practice). */
export function defaultFormat(day: string): MatchFormat {
  const wd = new Date(`${day}T12:00:00Z`).getUTCDay()
  return wd === 0 || wd === 6 ? 'bo3' : 'bo1'
}
