/**
 * Chance of winning a round against the current metagame, from my own matches against each archetype. Pure.
 * Ties are left out, as in `expectedWin`: the simulator decides them apart, with their real rate.
 */
import { PRIOR_GAMES, type MetaDeck } from './meta.ts'
import { addResult, emptyTally, type Match, type Tally } from './stats.ts'
import { expectedWin } from './winRate.ts'

/** With fewer matches than this behind it, it is worth little more than my overall rate. */
export const FEW_MATCHES = 20

export interface OwnRival {
  id: string
  name: string
  icons: string[]
  /** % of the field. */
  share: number
  record: Tally
}
export interface OwnMatchups {
  /** Percentage to use, 10–90. */
  pct: number
  /** My overall rate with these decks, which fills in for the archetypes I have not played. */
  base: number
  /** Matches with a winner against archetypes of the metagame: what the percentage is based on. */
  n: number
  /** Ties against them, left out. */
  ties: number
  /** Matches against anything else (or unknown): they only count in `base`. */
  outside: number
  /** % of the field I have played against. */
  covered: number
  /** The most common first. */
  rivals: OwnRival[]
}

/** `rivalId` tells which archetype the rival played. `decks`: the metagame, with the share expected of each. */
export function ownMatchups(ms: readonly Match[], rivalId: (r: Match['r']) => string, decks: readonly MetaDeck[]): OwnMatchups {
  const auto = expectedWin(ms)
  // «Other» is many decks at once: what I did against one says nothing about the rest.
  const field = new Map(decks.filter((d) => d.id !== 'other').map((d) => [d.id, d]))
  const records = new Map<string, Tally>()
  let outside = 0
  for (const m of ms) {
    const id = rivalId(m.r)
    if (!field.has(id)) {
      outside++
      continue
    }
    if (!records.has(id)) records.set(id, emptyTally())
    addResult(records.get(id)!, m.r.result)
  }
  const rivals = [...records].map(([id, record]) => ({ id, name: field.get(id)!.name, icons: field.get(id)!.icons, share: field.get(id)!.p1, record })).sort((a, b) => b.share - a.share)
  const total = decks.reduce((s, d) => s + d.p1, 0) || 1
  const base = auto.pct / 100
  // Each matchup starts at my overall rate, worth PRIOR_GAMES matches, so that a couple of games don't say too much.
  const extra = rivals.reduce((s, { share, record: { w, l } }) => s + (share / total) * ((w + PRIOR_GAMES * base) / (w + l + PRIOR_GAMES) - base), 0)
  const sum = (f: (r: OwnRival) => number) => rivals.reduce((s, r) => s + f(r), 0)
  return {
    pct: Math.min(90, Math.max(10, Math.round((base + extra) * 100))),
    base: auto.pct,
    n: sum((r) => r.record.w + r.record.l),
    ties: sum((r) => r.record.t),
    outside,
    covered: (sum((r) => r.share) / total) * 100,
    rivals,
  }
}
