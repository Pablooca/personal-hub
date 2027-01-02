/**
 * Swiss simulator. Inside a score group wins and losses cancel out, so only
 * ties, pair-downs, byes and drops are random: simulating *counts per score*
 * instead of individual players makes thousands of runs instant, even with
 * 8 000 players.
 */
import type { AdvanceRule, TopCutType } from '../types'
import { placesFor } from './phases.ts'

/** End of a Swiss phase: after `round`, only those who meet `rule` keep playing. */
export interface Gate {
  round: number
  rule: AdvanceRule
  /** Players that really went on, when I know it. */
  known?: number | null
}

export interface SimConfig {
  /** Everyone in the event, late registrations included. */
  players: number
  /**
   * Of them, late registrations: `late[i]` join after round i + 1 with every round so far lost
   * (0-1 after round 1, 0-2 after round 2…).
   */
  late?: number[]
  /** Of them too, late registrations given a bye for every round they missed: `lateBye[i]` join after round i + 1 at 1-0, 2-0… */
  lateBye?: number[]
  rounds: number
  /** Probability that a match ends in a tie (TCG BO3: the real one, see tieRate.ts; 0 for BO1 and VGC). */
  tieRate: number
  /** Players that dropped after each round already played (index 0 = after round 1). */
  drops: number[]
  /** Expected fraction of the remaining players that drops after each future round. */
  dropRate: number
  /** Official two-day structure: a points threshold after phase one. Ignored when there are `gates`. */
  phase: { rounds: number; threshold: number } | null
  /** Ends of the Swiss phases of the tournament, except the last one. */
  gates?: Gate[]
  /** Who gets into the top cut when the last phase has its own rule (e.g. 24 points or more, max 8); otherwise `topCut`. */
  cutRule?: AdvanceRule | null
  /** How Op Win % is counted: the Play! Pokémon handbook (default) or Limitless, phase by phase. */
  owp?: 'handbook' | 'limitless'
  topCut: number
  topCutType: TopCutType
  cap: number
  sims?: number
  seed?: number
}

export interface ScoreLine {
  points: number
  /** Average number of active players finishing with these points. */
  players: number
  /** Probability that a player with these points is in the top cut. */
  qualify: number
  /** Average standing range (1-based). */
  from: number
  to: number
}

export interface SimResult {
  lines: ScoreLine[] // highest score first
  byPoints: Map<number, number>
  /** Fewest points that practically always / sometimes make the cut. */
  safe: number | null
  bubble: number | null
  /** Active players left at the end (average) and seats in the cut (average). */
  active: number
  seats: number
  /** For each phase cut: chance of going on with a given score at that moment. */
  gates: { round: number; byPoints: Map<number, number> }[]
}

/** The phase cuts of a tournament, in order. */
export const gatesOf = (cfg: Pick<SimConfig, 'phase' | 'gates' | 'rounds'>): Gate[] =>
  (cfg.gates ?? (cfg.phase ? [{ round: cfg.phase.rounds, rule: { points: cfg.phase.threshold, top: null, max: null } }] : [])).filter((g) => g.round < cfg.rounds)

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function binomial(n: number, p: number, rnd: () => number): number {
  if (n <= 0 || p <= 0) return 0
  if (p >= 1) return n
  if (n > 60) {
    // Normal approximation (Box–Muller) is plenty for big groups.
    const z = Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())
    return Math.max(0, Math.min(n, Math.round(n * p + z * Math.sqrt(n * p * (1 - p)))))
  }
  let k = 0
  for (let i = 0; i < n; i++) if (rnd() < p) k++
  return k
}

/** One round of Swiss pairings over counts per score. */
export function playRound(counts: Float64Array, tieRate: number, rnd: () => number): Float64Array {
  const next = new Float64Array(counts.length + 3)
  let floater = -1 // score of the player paired down from the group above
  const duel = (a: number, b: number) => {
    const r = rnd()
    if (r < tieRate) {
      next[a + 1]++
      next[b + 1]++
    } else if (r < tieRate + (1 - tieRate) / 2) {
      next[a + 3]++
      next[b]++
    } else {
      next[a]++
      next[b + 3]++
    }
  }
  for (let p = counts.length - 1; p >= 0; p--) {
    let n = counts[p]
    if (!n) continue
    if (floater >= 0) {
      duel(floater, p)
      floater = -1
      n--
    }
    if (n % 2 === 1) {
      floater = p
      n--
    }
    const pairs = n / 2
    const ties = binomial(pairs, tieRate, rnd)
    next[p + 1] += 2 * ties
    next[p + 3] += pairs - ties
    next[p] += pairs - ties
  }
  if (floater >= 0) next[floater + 3]++ // bye
  return next
}

/** Weight of an undefeated player: someone at X-0 still drops now and then (illness, travel, a long day). */
export const RESIDUAL_DROP = 0.01

/**
 * How likely a player on `points` after `round` is to drop, in [RESIDUAL_DROP, 1]: the share of points lost, squared
 * (0-3 → 1, 2-1 → 0.11, 4-1 → 0.04), never below the residual. Used as a weight by both engines.
 */
export function dropWeight(points: number, round: number): number {
  const max = round * 3
  if (max <= 0) return 1
  const lost = Math.min(1, Math.max(0, (max - points) / max))
  return Math.max(RESIDUAL_DROP, lost ** 2)
}

/**
 * Drop rate seen so far: drops ÷ active players, averaged over the rounds whose drops were noted (blanks are skipped).
 * Active players follow the event: round 1 players, minus drops, cut to those who went on at a phase end, plus late
 * registrations. 0 when no round has its drops noted.
 */
export function observedDropRate(cfg: Pick<SimConfig, 'players' | 'late' | 'lateBye' | 'gates'>, drops: readonly (number | null | undefined)[]): number {
  const late = lateOf(cfg, Math.max(2, Math.floor(cfg.players)))
  let active = Math.max(2, Math.floor(cfg.players)) - [...late.loss, ...late.bye].reduce((a, b) => a + b, 0)
  const rates: number[] = []
  drops.forEach((d, i) => {
    const round = i + 1
    if (d !== null && d !== undefined && active > 0) rates.push(Math.min(1, Math.max(0, d) / active))
    active = Math.max(0, active - Math.max(0, d ?? 0))
    const known = cfg.gates?.find((g) => g.round === round)?.known
    if (known) active = Math.min(active, known)
    active += (late.loss[i] ?? 0) + (late.bye[i] ?? 0)
  })
  return rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : 0
}

/** Remove `n` players, mostly from the lowest scores (people who are out of contention). */
export function applyDrops(counts: Float64Array, n: number, round: number, rnd: () => number): void {
  let active = 0
  for (const c of counts) active += c
  let left = Math.min(Math.round(n), Math.max(0, active - 2))
  while (left > 0) {
    let sum = 0
    for (let p = 0; p < counts.length; p++) sum += counts[p] * dropWeight(p, round)
    let batch = 0
    const goal = left
    for (let p = 0; p < counts.length && batch < goal; p++) {
      if (!counts[p]) continue
      const want = (goal * counts[p] * dropWeight(p, round)) / sum
      const take = Math.min(counts[p], goal - batch, Math.floor(want) + (rnd() < want % 1 ? 1 : 0))
      counts[p] -= take
      batch += take
    }
    left -= batch
    if (!batch) {
      // Rounding left nothing to take: drop one from the bottom.
      const p = counts.findIndex((c) => c > 0)
      if (p < 0) return
      counts[p]--
      left--
    }
  }
}

/** Late registrations per round (with a loss, then with a bye), leaving at least two players for round 1. */
export function lateOf(cfg: Pick<SimConfig, 'late' | 'lateBye'>, players: number): { loss: number[]; bye: number[] } {
  let room = Math.max(0, players - 2)
  const fit = (list: readonly number[] | undefined) =>
    (list ?? []).map((n) => {
      const k = Math.max(0, Math.min(room, Math.floor(n || 0)))
      room -= k
      return k
    })
  const loss = fit(cfg.late)
  return { loss, bye: fit(cfg.lateBye) }
}
const sum = (l: readonly number[]) => l.reduce((a, b) => a + b, 0)

/** Seats and the chance of one player tied on `points` getting one of them. */
export function cutChance(above: number, equal: number, size: number, type: TopCutType, cap: number): number {
  if (!size || equal <= 0) return 0
  if (type === 'asymmetric') {
    // Everyone tied on points with the Nth player gets in, up to the cap.
    if (above >= size) return 0
    const limit = Math.max(cap, size)
    return above + equal <= limit ? 1 : Math.max(0, (limit - above) / equal)
  }
  if (above >= size) return 0
  return above + equal <= size ? 1 : (size - above) / equal
}

/** Chance of one player on `points` (with `above` players over them and `equal` on their score) of meeting a phase rule. */
export function ruleChance(rule: AdvanceRule, points: number, above: number, equal: number, withPoints: number, known?: number | null): number {
  const ok = rule.points !== null && points >= rule.points
  if (ok && rule.max === null) return 1
  // More people than the top N went on: all of them got in on points.
  if (known && !ok && known > (rule.top ?? 0)) return 0
  const places = known || placesFor(rule, ok ? Math.max(withPoints, above + equal) : withPoints)
  return above >= places ? 0 : above + equal <= places ? 1 : (places - above) / equal
}
const reaching = (counts: ArrayLike<number>, rule: AdvanceRule) => {
  let n = 0
  if (rule.points !== null) for (let p = rule.points; p < counts.length; p++) n += counts[p]
  return n
}

export function simulateSwiss(cfg: SimConfig): SimResult {
  const rounds = Math.max(1, Math.min(30, Math.floor(cfg.rounds)))
  const players = Math.max(2, Math.floor(cfg.players))
  const late = lateOf(cfg, players)
  const sims = cfg.sims ?? 600
  const rnd = mulberry32(cfg.seed ?? 20261125)
  const size = rounds * 3 + 1
  const sumCount = new Float64Array(size)
  const sumIn = new Float64Array(size)
  const hypo = new Float64Array(size)
  const sumAbove = new Float64Array(size)
  let seats = 0
  let activeSum = 0
  const gates = gatesOf({ ...cfg, rounds }).map((g) => ({ ...g, n: new Float64Array(size), in: new Float64Array(size), hypo: new Float64Array(size) }))

  for (let s = 0; s < sims; s++) {
    let counts = new Float64Array(1)
    counts[0] = players - sum(late.loss) - sum(late.bye)
    for (let r = 1; r <= rounds; r++) {
      counts = playRound(counts, cfg.tieRate, rnd) as Float64Array<ArrayBuffer>
      const known = cfg.drops[r - 1]
      if (r < rounds) {
        let active = 0
        for (const c of counts) active += c
        const n = known !== undefined ? known : binomial(active, cfg.dropRate, rnd)
        if (n > 0) applyDrops(counts, n, r, rnd)
        for (const g of gates) {
          if (g.round !== r) continue
          const withPoints = reaching(counts, g.rule)
          const places = g.known || placesFor(g.rule, withPoints)
          let above = 0
          let lifted = 0
          for (let p = size - 1; p >= 0; p--) {
            const c = counts[p] ?? 0
            g.n[p] += c
            if (c) g.in[p] += c * ruleChance(g.rule, p, above, c, withPoints, g.known)
            g.hypo[p] += ruleChance(g.rule, p, above, Math.max(1, c), withPoints, g.known)
            if (c) counts[p] = Math.max(0, Math.min(c, places - above))
            above += c
            // My estimate fell short: the rest of those who went on had the points too.
            if (g.known && g.rule.points !== null && g.known > (g.rule.top ?? 0) && p < g.rule.points && c) {
              lifted += counts[p]
              counts[p] = 0
            }
          }
          if (lifted) counts[g.rule.points!] += lifted
        }
      } else if (known) applyDrops(counts, known, r, rnd)
      // Late registrations join now with every round lost, or won by bye (after this round's drops).
      counts[0] += late.loss[r - 1] ?? 0
      counts[r * 3] += late.bye[r - 1] ?? 0
    }
    let above = 0
    const rule = cfg.topCut ? cfg.cutRule : null
    const withPoints = rule ? reaching(counts, rule) : 0
    const enter = (p: number, equal: number) => (rule ? ruleChance(rule, p, above, equal, withPoints) : cutChance(above, equal, cfg.topCut, cfg.topCutType, cfg.cap))
    for (let p = size - 1; p >= 0; p--) {
      const c = counts[p] ?? 0
      const chance = c ? enter(p, c) : 0
      sumCount[p] += c
      sumIn[p] += chance * c
      seats += chance * c
      // "If I were the only one with this score": used when a score almost never happens.
      hypo[p] += enter(p, Math.max(1, c))
      sumAbove[p] += above
      above += c
    }
    activeSum += above
  }

  const lines: ScoreLine[] = []
  const byPoints = new Map<number, number>()
  for (let p = size - 1; p >= 0; p--) {
    const avg = sumCount[p] / sims
    const qualify = sumCount[p] > 0 ? sumIn[p] / sumCount[p] : hypo[p] / sims
    byPoints.set(p, qualify)
    if (avg < 0.005) continue
    const from = sumAbove[p] / sims + 1
    lines.push({ points: p, players: avg, qualify, from, to: from + Math.max(1, avg) - 1 })
  }
  const asc = [...lines].reverse()
  return {
    lines,
    byPoints,
    safe: cfg.topCut ? (asc.find((l) => l.qualify >= 0.99)?.points ?? null) : null,
    bubble: cfg.topCut ? (asc.find((l) => l.qualify >= 0.02)?.points ?? null) : null,
    active: activeSum / sims,
    seats: seats / sims,
    gates: gates.map((g) => ({ round: g.round, byPoints: new Map(Array.from(g.n, (n, p) => [p, n > 0 ? g.in[p] / n : g.hypo[p] / sims] as const)) })),
  }
}

export interface MyState {
  wins: number
  losses: number
  ties: number
}

/** Distribution of my final points, given my record and my expected win / tie rate. Whoever misses a phase cut loses their probability. */
export function myFinalPoints(me: MyState, rounds: number, winRate: number, tieRate: number, gates: SimResult['gates'] = []): Map<number, number> {
  const played = me.wins + me.losses + me.ties
  let dist = new Map<number, number>([[me.wins * 3 + me.ties, 1]])
  const gate = (round: number, d: Map<number, number>) => {
    const g = gates.find((x) => x.round === round)
    if (!g) return d
    const out = new Map<number, number>()
    for (const [p, v] of d) {
      const c = v * (g.byPoints.get(p) ?? 0)
      if (c > 0) out.set(p, c)
    }
    return out
  }
  if (played >= 1) dist = gate(played, dist)
  for (let r = played + 1; r <= rounds; r++) {
    const next = new Map<number, number>()
    const add = (p: number, v: number) => v > 0 && next.set(p, (next.get(p) ?? 0) + v)
    for (const [p, v] of dist) {
      add(p + 3, v * (1 - tieRate) * winRate)
      add(p + 1, v * tieRate)
      add(p, v * (1 - tieRate) * (1 - winRate))
    }
    dist = gate(r, next)
  }
  return dist
}

/** Chance of still being in after each phase cut (1 for the ones already behind me). */
export const myGates = (me: MyState, winRate: number, tieRate: number, gates: SimResult['gates']): number[] =>
  gates.map((g) => (me.wins + me.losses + me.ties > g.round ? 1 : [...myFinalPoints(me, g.round, winRate, tieRate, gates).values()].reduce((a, b) => a + b, 0)))

export const myChance = (dist: Map<number, number>, sim: SimResult) => {
  let c = 0
  for (const [p, v] of dist) c += v * (sim.byPoints.get(p) ?? 0)
  return Math.min(1, c)
}

/** For each possible number of further wins (no ties): final points and chance of making the cut. */
export function scenarios(me: MyState, rounds: number, sim: SimResult): { wins: number; losses: number; points: number; qualify: number }[] {
  const played = me.wins + me.losses + me.ties
  const left = Math.max(0, rounds - played)
  const out = []
  for (let w = left; w >= 0; w--) {
    const points = (me.wins + w) * 3 + me.ties
    // Can this number of wins get past the phase cuts? (best case: win first)
    let pass = 1
    for (const g of sim.gates) if (played <= g.round) pass *= g.byPoints.get(me.wins * 3 + me.ties + Math.min(w, g.round - played) * 3) ?? 0
    out.push({ wins: w, losses: left - w, points, qualify: pass * (sim.byPoints.get(points) ?? 0) })
  }
  return out
}
