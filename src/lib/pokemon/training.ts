/**
 * Road to Birmingham training analytics: everything needed to judge a candidate deck for
 * Day 2 from practice games (mostly Pokémon TCG Live ladder, random pairings). Pure.
 */
import type { GameCause } from '../types'
import type { Record3 } from './meta'

export interface TrainGame {
  result: 'win' | 'loss' | 'tie'
  format: 'bo1' | 'bo3'
  wentFirst: boolean | null
  cause: GameCause
  /** Limitless Labs archetype of the rival, or its own key when it is not in the meta (see rivalId.ts); null = unknown. */
  rival: string | null
  date: string
}

export const SELF_CAUSES: readonly GameCause[] = ['brick', 'mulligan', 'misplay']
export const CAUSE_LABELS: Record<Exclude<GameCause, ''>, string> = {
  brick: 'Brick',
  mulligan: 'Mulligan',
  misplay: 'Misplay',
  prized: 'Prized',
  godhand: 'Rival God-Hand',
  outplayed: 'Outplayed',
}
/** Games per version for a ±10-point win rate at 95 % confidence. */
export const SAMPLE_TARGET = 100
/** Minimum games against a key archetype before it stops being a blind spot. */
export const MATCHUP_MIN = 5
/** Archetypes with this Day 1 share or more are "key". */
export const KEY_SHARE = 3
/** The regional is BO3: a BO1 result says about half as much about a matchup. */
export const BO1_WEIGHT = 0.5

const empty = (): Record3 => ({ w: 0, t: 0, l: 0 })
const add = (r: Record3, res: TrainGame['result'], k = 1) => {
  r[res === 'win' ? 'w' : res === 'loss' ? 'l' : 't'] += k
}
export const n3 = (r: Record3) => r.w + r.t + r.l
/** Win % with ties as a third of a win; null without games. */
export const rate3 = (r: Record3) => (n3(r) ? ((r.w + r.t / 3) / n3(r)) * 100 : null)

export interface TrainStats {
  games: number
  all: Record3
  bo1: Record3
  bo3: Record3
  first: Record3
  second: Record3
  /** Raw results per rival archetype. */
  byRival: Map<string, Record3>
  /** Results per rival weighted for the model (BO1 counts BO1_WEIGHT). */
  weighted: Map<string, Record3>
  losses: number
  causes: Record<Exclude<GameCause, ''>, number>
  /** Losses I caused myself (brick, mulligan, misplay). */
  selfLosses: number
  /** Losses with a cause tagged. */
  taggedLosses: number
}

export function trainStats(games: readonly TrainGame[]): TrainStats {
  const s: TrainStats = {
    games: games.length, all: empty(), bo1: empty(), bo3: empty(), first: empty(), second: empty(), byRival: new Map(), weighted: new Map(), losses: 0,
    causes: { brick: 0, mulligan: 0, misplay: 0, prized: 0, godhand: 0, outplayed: 0 }, selfLosses: 0, taggedLosses: 0,
  }
  for (const g of games) {
    add(s.all, g.result)
    add(g.format === 'bo1' ? s.bo1 : s.bo3, g.result)
    if (g.wentFirst !== null) add(g.wentFirst ? s.first : s.second, g.result)
    if (g.rival) {
      const r = s.byRival.get(g.rival) ?? empty()
      add(r, g.result)
      s.byRival.set(g.rival, r)
      const w = s.weighted.get(g.rival) ?? empty()
      add(w, g.result, g.format === 'bo1' ? BO1_WEIGHT : 1)
      s.weighted.set(g.rival, w)
    }
    if (g.result === 'loss') {
      s.losses++
      if (g.cause) {
        s.causes[g.cause]++
        s.taggedLosses++
        if (SELF_CAUSES.includes(g.cause)) s.selfLosses++
      }
    }
  }
  return s
}

/** Self-defeat rate: share of tagged losses caused by brick, mulligan or misplay (%); null when none is tagged. */
export const selfDefeatRate = (s: TrainStats) => (s.taggedLosses ? (s.selfLosses / s.taggedLosses) * 100 : null)
/**
 * Consistency index (0–100): share of games NOT lost to my own list or play. 100 = never
 * bricked nor misplayed. Untagged losses count as the rival's merit.
 */
export const consistencyIndex = (s: TrainStats) => (s.games ? (1 - s.selfLosses / s.games) * 100 : null)

/** Simple (unweighted) win rate of the ladder vs the one weighted by the real Day 1 share. */
export function trueWinrate(shares: ReadonlyMap<string, number>, expected: (id: string) => number): number {
  let s = 0
  let w = 0
  for (const [id, share] of shares) {
    if (share <= 0) continue
    s += share * expected(id)
    w += share
  }
  return w ? (s / w) * 100 : 0
}

export interface BlindSpot {
  id: string
  share: number
  games: number
  /** Games I would have played against it if the ladder matched the tournament meta. */
  expected: number
}
/** Key archetypes (≥ KEY_SHARE % of Day 1) with fewer than MATCHUP_MIN games, most played first. */
export function blindSpots(shares: ReadonlyMap<string, number>, s: TrainStats, minShare = KEY_SHARE, minGames = MATCHUP_MIN): BlindSpot[] {
  return [...shares]
    .filter(([, share]) => share >= minShare)
    .map(([id, share]) => ({ id, share, games: n3(s.byRival.get(id) ?? empty()), expected: (s.games * share) / 100 }))
    .filter((b) => b.games < minGames)
    .sort((a, b) => b.share - a.share)
}

/** Share of the Day 1 meta covered by archetypes with at least MATCHUP_MIN games (%). */
export function coverage(shares: ReadonlyMap<string, number>, s: TrainStats, minGames = MATCHUP_MIN): number {
  let c = 0
  let t = 0
  for (const [id, share] of shares) {
    t += share
    if (n3(s.byRival.get(id) ?? empty()) >= minGames) c += share
  }
  return t ? (c / t) * 100 : 0
}

/** Ladder share of each archetype I met (%), to compare with the tournament share. */
export function ladderShares(s: TrainStats): Map<string, number> {
  const known = [...s.byRival.values()].reduce((a, r) => a + n3(r), 0)
  return new Map([...s.byRival].map(([id, r]) => [id, known ? (n3(r) / known) * 100 : 0]))
}

/** Day 2 traffic light against the field's average conversion. */
export function light(chance: number, avgConv: number): 'green' | 'amber' | 'red' {
  if (chance >= avgConv * 1.5) return 'green'
  if (chance >= avgConv) return 'amber'
  return 'red'
}

/** Monday of the ISO week of a YYYY-MM-DD day. */
export function weekOf(day: string): string {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d.toISOString().slice(0, 10)
}
