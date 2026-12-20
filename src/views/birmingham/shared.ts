import type { MetaFile } from '../../lib/pokemon/meta'
import type { Match } from '../../lib/pokemon/stats'
import type { TrainGame } from '../../lib/pokemon/training'
import type { GameCause, MatchFormat } from '../../lib/types'
import { ARCHETYPE, META } from '../pokemon/data'
import { causeFor } from '../../lib/pokemon/quickLog'

/** The single cause the Entreno analysis reads: the saved one, or the one the quick-log reasons imply (rounds only have reasons). */
const causeOfRow = (r: { cause?: GameCause; reasons?: string[] }): GameCause => r.cause || causeFor(r.reasons ?? [])

export const BIRMINGHAM_DAY1 = '2027-01-30'
export const DECK_LOCK = '2027-01-03'
export const LIST_LOCK = '2027-01-24'
/** Training for Birmingham starts from zero on this day: earlier games still count in Pokémon, not here. */
export const TRAINING_START = '2026-12-12'
/** Demo Mode has no history: its sample games are dated from two weeks ago. */
export const trainingStart = (demo: boolean) => (demo ? '2000-01-01' : TRAINING_START)

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, "'").trim()

/** Labs archetype of an opponent, from the app archetype (by name) or the custom deck name. */
export function labsIdOf(meta: MetaFile, r: Pick<Match['r'], 'opponent_archetype' | 'opponent_deck_name'>): string | null {
  if (meta.decks.some((d) => d.id === r.opponent_archetype)) return r.opponent_archetype
  const byName = new Map(meta.decks.map((d) => [fold(d.name), d.id]))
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

/** Practice games of some decks, in the shape the training model reads. */
export function trainGames(meta: MetaFile, ms: readonly Match[], deckIds: ReadonlySet<string>, from = TRAINING_START): TrainGame[] {
  const out: TrainGame[] = []
  for (const m of ms) {
    if (m.t.game !== 'tcg' || !m.t.deck_id || !deckIds.has(m.t.deck_id) || m.t.date < from) continue
    const res = m.r.result
    if (res !== 'win' && res !== 'loss' && res !== 'tie') continue
    out.push({ result: res, format: m.format, wentFirst: m.r.went_first, cause: causeOfRow(m.r as { cause?: GameCause; reasons?: string[] }), rival: labsIdOf(meta, m.r), date: m.t.date })
  }
  return out
}

export const rec3Text = (r: { w: number; t: number; l: number }) => `${fmtN(r.w)}-${fmtN(r.l)}${r.t ? `-${fmtN(r.t)}` : ''}`
const fmtN = (v: number) => (Number.isInteger(v) ? String(v) : v.toLocaleString('es-ES', { maximumFractionDigits: 1 }))
export const pct = (v: number | null, digits = 1) => (v === null || !Number.isFinite(v) ? '—' : `${v.toLocaleString('es-ES', { maximumFractionDigits: digits, minimumFractionDigits: digits })} %`)

/** BO1 from Monday to Friday, BO3 at the weekend (the user's usual practice). */
export function defaultFormat(day: string): MatchFormat {
  const wd = new Date(`${day}T12:00:00Z`).getUTCDay()
  return wd === 0 || wd === 6 ? 'bo3' : 'bo1'
}

export const LIGHT_CLS = {
  green: 'bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-rose-500',
} as const
