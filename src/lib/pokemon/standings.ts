/**
 * Final standing chances with the real tiebreaker (Op Win %).
 * The field is simulated player by player; my own opponents use the records I noted.
 */
import type { AdvanceRule, RivalRecord, RoundResult, TopCutType } from '../types'
import { scored } from './stats.ts'
import { dropWeight, gatesOf, lateOf, mulberry32, type Gate, type SimConfig } from './simulate.ts'
import { placesFor } from './phases.ts'

/** Handbook 5.3.3.1: wins ÷ rounds, 25 %–100 % (75 % after dropping); byes are ignored. */
export function winPct(wins: number, rounds: number, dropped = false): number {
  if (rounds <= 0) return 0.25
  return Math.min(dropped ? 0.75 : 1, Math.max(0.25, wins / rounds))
}
export const recordRounds = (r: RivalRecord) => r.w + r.l + r.t
/**
 * Win % of an opponent. Handbook: wins ÷ rounds without byes, 75 % at most after dropping.
 * Limitless (checked against its standings): ties count half, a bye is a win, no cap for dropping.
 */
export function rivalWp(r: RivalRecord, limitless = false): number {
  if (!limitless) return rivalWinPct(r)
  const n = recordRounds(r)
  return n ? Math.min(1, Math.max(0.25, (r.w + r.t / 2) / n)) : 0.25
}
/** How Op Win % is counted in an event: Limitless counts each Swiss phase on its own. `starts`: first round (0-based) of each phase. */
export interface OwpRule {
  limitless: boolean
  starts: number[]
  /** Swiss rounds in all. */
  rounds: number
}
/** Rounds of the phase that starts at `start`. */
export const phaseLength = (start: number, starts: readonly number[], rounds: number) => (starts.find((s) => s > start) ?? rounds) - start
/**
 * Limitless: a record longer than its phase is the rival's whole event, not the phase, so it can't be used
 * (from it there's no way to know how they did in that phase).
 */
export const fitsPhase = (rec: RivalRecord | null, length: number): rec is RivalRecord => !!rec && recordRounds(rec) <= length
/** First round (0-based) of the phase of round `index`. */
export const phaseStart = (index: number, starts: readonly number[]) => starts.reduce((a, s) => (s <= index ? Math.max(a, s) : a), 0)
/** A record that stops right at the end of a phase, short of its points: that player did not go on, so nothing is missing. */
export const outAtGate = (r: RivalRecord, gates: readonly Pick<Gate, 'round' | 'rule'>[]) =>
  gates.some((g) => recordRounds(r) === g.round && g.rule.points !== null && r.w * 3 + r.t < g.rule.points)
/** Has this record all the rounds that opponent played, when I have played `played`? */
export const recordComplete = (r: RivalRecord, played: number, gates: readonly Pick<Gate, 'round' | 'rule'>[]) => r.dropped || recordRounds(r) >= played || outAtGate(r, gates)
export function rivalWinPct(r: RivalRecord): number {
  const bye = r.bye && r.w > 0 ? 1 : 0
  return winPct(r.w - bye, recordRounds(r) - bye, r.dropped)
}

// --------------------------------------------------------------------- field
export interface Table {
  /** Active players per score. */
  count: Int32Array
  /** Op Win % of the players on each score, ascending. */
  owp: Float64Array[]
}
export interface FieldSim extends Table {
  /** Standings at the end of each phase before the last, and the lowest score that went on. */
  gates: (Table & { line: number })[]
  /** Active players per score when each round was paired (index 0 = round 1). */
  pre: Int32Array[]
}

export function simulateField(cfg: SimConfig, sims?: number): FieldSim[] {
  const n = Math.max(2, Math.floor(cfg.players))
  const R = Math.max(1, Math.min(30, Math.floor(cfg.rounds)))
  const runs = sims ?? Math.max(60, Math.min(500, Math.floor(1_600_000 / (n * R))))
  const rnd = mulberry32(cfg.seed ?? 20261125)
  const out: FieldSim[] = []
  const opp = new Int32Array(n * R)
  const phaseCuts = gatesOf({ ...cfg, rounds: R })
  const limitless = cfg.owp === 'limitless'

  for (let s = 0; s < runs; s++) {
    const pre: Int32Array[] = []
    const pts = new Int32Array(n)
    const wins = new Int32Array(n) // without byes
    const rounds = new Int32Array(n) // without byes
    const met = new Int32Array(n)
    // Limitless: the same, phase by phase (ties half, byes as wins) and where each phase starts in `opp`.
    const lw = new Float64Array(n)
    const lr = new Int32Array(n)
    const from = new Int32Array(n)
    const gone = new Uint8Array(n) // 1 dropped · 2 did not reach the next phase
    const owpOf = (p: number) => {
      let sum = 0
      const k0 = limitless ? from[p] : 0
      for (let k = k0; k < met[p]; k++) {
        const o = opp[p * R + k]
        sum += limitless ? (lr[o] ? Math.min(1, Math.max(0.25, lw[o] / lr[o])) : 0.25) : winPct(wins[o], rounds[o], gone[o] === 1)
      }
      return met[p] > k0 ? sum / (met[p] - k0) : 0
    }
    const standingsOf = (list: readonly number[], owp: (p: number) => number): Table => {
      const size = R * 3 + 1
      const count = new Int32Array(size)
      const lists: number[][] = Array.from({ length: size }, () => [])
      for (const p of list) {
        count[pts[p]]++
        lists[pts[p]].push(owp(p))
      }
      return { count, owp: lists.map((l) => Float64Array.from(l).sort()) }
    }
    const gates: FieldSim['gates'] = []
    // The last players are late registrations: `late.loss[i]` and `late.bye[i]` of them join after round i + 1.
    const late = lateOf(cfg, n)
    let next = n - [...late.loss, ...late.bye].reduce((a, b) => a + b, 0)
    let active = Array.from({ length: next }, (_, i) => i)

    for (let r = 1; r <= R; r++) {
      const snap = new Int32Array(R * 3 + 1)
      for (const p of active) snap[pts[p]]++
      pre.push(snap)
      // Score groups, shuffled inside.
      const groups: number[][] = Array.from({ length: r * 3 + 1 }, () => [])
      for (const p of active) groups[pts[p]].push(p)
      const queue: number[] = []
      for (let g = groups.length - 1; g >= 0; g--) {
        const list = groups[g]
        for (let i = list.length - 1; i > 0; i--) {
          const j = Math.floor(rnd() * (i + 1))
          ;[list[i], list[j]] = [list[j], list[i]]
        }
        queue.push(...list)
      }
      for (let i = 0; i + 1 < queue.length; i += 2) {
        const [a, b] = [queue[i], queue[i + 1]]
        opp[a * R + met[a]++] = b
        opp[b * R + met[b]++] = a
        rounds[a]++
        rounds[b]++
        lr[a]++
        lr[b]++
        const x = rnd()
        if (x < cfg.tieRate) {
          pts[a]++
          pts[b]++
          lw[a] += 0.5
          lw[b] += 0.5
        } else {
          const w = x < cfg.tieRate + (1 - cfg.tieRate) / 2 ? a : b
          pts[w] += 3
          wins[w]++
          lw[w]++
        }
      }
      if (queue.length % 2) {
        const p = queue[queue.length - 1] // bye
        pts[p] += 3
        lw[p]++
        lr[p]++
      }
      if (r === R) break
      const known = cfg.drops[r - 1]
      let drop = known !== undefined ? known : Math.round(active.length * cfg.dropRate)
      drop = Math.min(drop, Math.max(0, active.length - 2))
      for (let guard = 0; drop > 0 && guard < n * 30; guard++) {
        const p = active[Math.floor(rnd() * active.length)]
        // Players with more losses are the ones who leave; an undefeated one only rarely.
        if (!gone[p] && rnd() < dropWeight(pts[p], r)) {
          gone[p] = 1
          drop--
        }
      }
      // Out of tries (few low records left): the rest leave from the bottom, so the noted drops are exact.
      if (drop > 0)
        for (const p of active.filter((q) => !gone[q]).sort((a, b) => pts[a] - pts[b]).slice(0, drop)) {
          gone[p] = 1
          drop--
        }
      active = active.filter((p) => !gone[p])
      const phaseCut = phaseCuts.find((g) => g.round === r)
      if (phaseCut) {
        const { rule, known } = phaseCut
        const owp = new Map(active.map((p) => [p, owpOf(p)]))
        const order = [...active].sort((a, b) => pts[b] - pts[a] || owp.get(b)! - owp.get(a)!)
        const places = Math.min(order.length, known || placesFor(rule, rule.points === null ? 0 : order.filter((p) => pts[p] >= rule.points!).length))
        // More than the top N went on: all of them had the points, even if this simulation fell short.
        const byPoints = known && rule.points !== null && known > (rule.top ?? 0) ? rule.points : 0
        gates.push({ ...standingsOf(active, (p) => owp.get(p)!), line: places ? Math.max(byPoints, pts[order[places - 1]]) : Number.POSITIVE_INFINITY })
        for (const p of order.slice(0, places)) pts[p] = Math.max(pts[p], byPoints)
        for (const p of order.slice(places)) gone[p] = 2
        active = order.slice(0, places)
        // Limitless: the next phase is counted on its own.
        for (const p of active) {
          from[p] = met[p]
          lw[p] = 0
          lr[p] = 0
        }
      }
      const lost = late.loss[r - 1] ?? 0
      const byes = late.bye[r - 1] ?? 0
      if (lost + byes) {
        // They join after this round's drops; the rounds they lost count for their Win %.
        // With byes instead: 3 points per missed round; the handbook ignores byes, Limitless counts them as wins.
        const ids = Array.from({ length: lost + byes }, (_, i) => next + i)
        ids.forEach((p, i) => {
          lr[p] = r
          if (i >= lost) {
            pts[p] = r * 3
            lw[p] = r
          } else rounds[p] = r
        })
        active = active.concat(ids)
        next += lost + byes
      }
    }

    out.push({ ...standingsOf(active, owpOf), gates, pre })
  }
  return out
}

// ------------------------------------------------------------------------ me
export interface MyRound {
  result: RoundResult
  /** What I know about that opponent; null = not noted. */
  rival: RivalRecord | null
}

export interface Chances {
  /** Probability of making the top cut (null when there is none). */
  cut: number | null
  /** Swiss standing in the first K. */
  swiss: Map<number, number>
  /** Final result of the event in the first K (after the top cut). */
  final: Map<number, number>
  /** Likely Swiss standing: 10 %, 50 % and 90 %. */
  rank: [number, number, number] | null
  /** Expected final Op Win %. */
  owp: number | null
  /** Ends of phase: chance of going on, and (among the draws that got there) my standing and Op Win % at that moment. */
  gates: { round: number; pass: number; rank: [number, number, number] | null; owp: number | null }[]
  /** Simulated tournaments behind these numbers. */
  draws: number
}

/** My standing in a table with those points and Op Win %. One of the simulated players is me: leave one out of my score group. */
function rankIn(table: Table, points: number, owp: number, rnd: () => number): number {
  let above = 0
  for (let p = points + 1; p < table.count.length; p++) above += table.count[p]
  const list = table.owp[points] ?? new Float64Array()
  // How many of those tied with me have a better Op Win %.
  let lo = 0
  let hi = list.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (list[mid] <= owp) lo = mid + 1
    else hi = mid
  }
  const better = list.length ? ((list.length - lo) * (list.length - 1)) / list.length : 0
  return 1 + above + Math.floor(better) + (rnd() < better % 1 ? 1 : 0)
}
/** Places a rule gives in a table, when I finish it with `points`. */
function placesIn(rule: AdvanceRule, table: Table, points: number, rank: number): number {
  let n = 0
  if (rule.points !== null) for (let p = rule.points; p < table.count.length; p++) n += table.count[p]
  return placesFor(rule, rule.points !== null && points >= rule.points ? Math.max(n, rank) : n)
}

/** Record of an opponent right after our match, assuming Swiss pairing (same score as me). */
export function estimatedRival(before: { w: number; l: number; t: number }, mine: RoundResult): RivalRecord {
  return {
    w: before.w + (scored(mine) === 'loss' ? 1 : 0),
    l: before.l + (scored(mine) === 'win' ? 1 : 0),
    t: before.t + (scored(mine) === 'tie' ? 1 : 0),
    dropped: false,
    bye: false,
  }
}

/** My record before each of my rounds. */
export function recordsBefore(rounds: readonly MyRound[]) {
  const acc = { w: 0, l: 0, t: 0 }
  return rounds.map((r) => {
    const before = { ...acc }
    if (scored(r.result) === 'win') acc.w++
    else if (r.result === 'loss') acc.l++
    else acc.t++
    return before
  })
}

/** Current Op Win % with what I noted (estimates fill the gaps). */
export function currentOwp(rounds: readonly MyRound[]): number | null {
  const before = recordsBefore(rounds)
  const list = rounds.flatMap((r, i) => (r.result === 'bye' ? [] : [rivalWinPct(r.rival ?? estimatedRival(before[i], r.result))]))
  return list.length ? list.reduce((a, b) => a + b, 0) / list.length : null
}

/**
 * Win % an opponent will most likely have when I have played `played` rounds. A record that is not up to date
 * (or not noted: right after our match) goes on at 50 %, and stops at a phase cut it would not pass.
 */
export function projectedWinPct(rec: RivalRecord, played: number, gates: readonly Pick<Gate, 'round' | 'rule'>[] = [], limitless = false): number {
  if (recordComplete(rec, played, gates)) return rivalWp(rec, limitless)
  let { w, l } = rec
  for (let g = recordRounds(rec); g < played; g++) {
    const cut = gates.find((x) => x.round === g)
    if (cut && cut.rule.points !== null && w * 3 + rec.t < cut.rule.points) break
    w += 0.5
    l += 0.5
  }
  return rivalWp({ ...rec, w, l }, limitless)
}

/** My Op Win % now, with every opponent's record taken to this round. `estimated`: opponents not noted up to date. */
export function projectedOwp(all: readonly MyRound[], gates: readonly Pick<Gate, 'round' | 'rule'>[] = [], rule?: OwpRule): { owp: number | null; estimated: number; phase: number } {
  // Limitless: only the phase being played (or the last one played), with the records of that phase.
  const from = rule?.limitless && all.length ? phaseStart(all.length - 1, rule.starts) : 0
  const rounds = all.slice(from)
  const cuts = rule?.limitless ? [] : gates
  const before = recordsBefore(rounds)
  const length = rule?.limitless ? phaseLength(from, rule.starts, rule.rounds) : Number.POSITIVE_INFINITY
  const rival = (r: MyRound) => (fitsPhase(r.rival, length) ? r.rival : null)
  const list = rounds.flatMap((r, i) => (r.result === 'bye' ? [] : [rival(r) ?? estimatedRival(before[i], r.result)]))
  const estimated = rounds.filter((r) => r.result !== 'bye' && !(rival(r) && recordComplete(rival(r)!, rounds.length, cuts))).length
  const phase = rule ? rule.starts.filter((s) => s <= from).length : 1
  return { owp: list.length ? list.reduce((a, r) => a + projectedWinPct(r, rounds.length, cuts, rule?.limitless), 0) / list.length : null, estimated, phase }
}

const log2 = Math.log2

// ------------------------------------------------------------------- tables
export interface TableFit {
  /** Weight of each simulated field (sums to 1). */
  weights: Float64Array
  /** Rounds whose table was used (1-based). */
  used: number[]
  /** Simulated fields that really fit the tables (effective sample size). */
  ess: number
  /** No simulated field fits the tables: they were ignored. */
  mismatch: boolean
}

/**
 * How well each simulated field fits the tables where I played. Pairings go by score, table 1
 * for the highest, so table N in a round means about 2·(N − 1) players had my points or more.
 * Inside my score group my seat is random. Real events are not perfectly ordered (byes,
 * pair-downs, feature tables), so a table is a soft hint, not an exact count.
 * `tables[i]` is the table of round i + 1; `points[i]` my points before that round.
 */
export function tableFit(field: readonly FieldSim[], tables: readonly (number | null)[], points: readonly number[]): TableFit {
  const used = tables.flatMap((tb, i) => (tb && tb > 0 && points[i] !== undefined ? [i] : []))
  const weights = new Float64Array(field.length).fill(1)
  if (used.length) {
    for (let s = 0; s < field.length; s++) {
      let w = 1
      for (const i of used) {
        const snap = field[s].pre[i]
        if (!snap) continue
        const target = tables[i]!
        const P = points[i]
        let above = 0
        for (let p = P + 1; p < snap.length; p++) above += snap[p]
        const group = Math.max(1, snap[P] ?? 0)
        const h = Math.max(2, target * 0.05)
        // Seats far from the target add nothing: only look within 4 h tables.
        const lo = Math.max(above, 2 * (target - 1) - Math.ceil(8 * h))
        const hi = Math.min(above + group - 1, 2 * target + Math.ceil(8 * h))
        let sum = 0
        for (let seat = lo; seat <= hi; seat++) {
          const d = (Math.floor(seat / 2) + 1 - target) / h
          sum += Math.exp(-0.5 * d * d)
        }
        w *= sum / group
        if (w === 0) break
      }
      weights[s] = w
    }
  }
  let total = 0
  let sq = 0
  for (const w of weights) total += w
  const mismatch = total <= 1e-300
  if (mismatch) weights.fill(1)
  total = 0
  for (const w of weights) total += w
  for (let s = 0; s < weights.length; s++) {
    weights[s] /= total
    sq += weights[s] ** 2
  }
  return { weights, used: mismatch ? [] : used.map((i) => i + 1), ess: 1 / sq, mismatch }
}

/** Match wins needed from a cut of `m` players to be in the last `k`, for a given seed. */
export function winsNeeded(m: number, seed: number, k: number): number {
  if (k >= m) return seed <= k ? 0 : Number.POSITIVE_INFINITY
  const bracket = 2 ** Math.ceil(log2(Math.max(2, m)))
  const bye = seed <= bracket - m ? 1 : 0
  return Math.max(0, Math.round(log2(bracket / k)) - bye)
}

export function chances(
  cfg: SimConfig,
  field: readonly FieldSim[],
  mine: readonly MyRound[],
  opts: { winRate: number; ks: readonly number[]; topCutType: TopCutType; draws?: number; seed?: number; weights?: Float64Array; /** I am known to have played this round, so I passed the cuts before it. */ through?: number },
): Chances {
  const R = cfg.rounds
  const rnd = mulberry32(opts.seed ?? 4242)
  const perField = Math.max(1, Math.ceil((opts.draws ?? 4000) / field.length))
  const before = recordsBefore(mine)
  const swiss = new Map(opts.ks.map((k) => [k, 0]))
  const final = new Map(opts.ks.map((k) => [k, 0]))
  const ranks: number[] = []
  let inCut = 0
  let owpSum = 0
  let owpN = 0
  let total = 0
  const cuts = gatesOf(cfg).map((g) => ({ ...g, pass: 0, ranks: [] as number[], owp: 0 }))
  const limitless = cfg.owp === 'limitless'
  // Limitless: opponents' records are the ones of each phase, so my record before a round is too.
  const starts = [0, ...cuts.map((c) => c.round)]
  const fits = mine.map((m, i) => !limitless || fitsPhase(m.rival, phaseLength(phaseStart(i, starts), starts, R)))
  const local = limitless ? mine.map((_, i) => recordsBefore(mine.slice(phaseStart(i, starts), i + 1)).at(-1)!) : before
  const w0 = (1 - cfg.tieRate) / 2

  /** Record after round `to` of an opponent whose record is known up to now. */
  const playOn = (rec: RivalRecord, to: number, sim: FieldSim): RivalRecord => {
    if (rec.dropped) return rec
    let { w, l, t } = rec
    for (let g = w + l + t; g < to; g++) {
      if (!limitless && cuts.some((c, i) => c.round === g && w * 3 + t < sim.gates[i].line)) break
      const x = rnd()
      if (x < w0) w++
      else if (x < 2 * w0) l++
      else t++
    }
    return { ...rec, w, l, t }
  }
  const average = (list: readonly RivalRecord[]) => (list.length ? list.reduce((a, r) => a + rivalWp(r, limitless), 0) / list.length : 0)

  // With table weights the draws go to the fields that fit what I saw at my tables.
  const totalDraws = perField * field.length
  for (let si = 0; si < field.length; si++) {
    const sim = field[si]
    let n = perField
    if (opts.weights) {
      const x = opts.weights[si] * totalDraws
      n = Math.floor(x) + (rnd() < x % 1 ? 1 : 0)
    }
    for (let d = 0; d < n; d++) {
      total++
      const me = { w: 0, l: 0, t: 0 }
      let mePhase = { w: 0, l: 0, t: 0 }
      let opps: RivalRecord[] = []
      let start = 0
      let out = false
      for (let r = 0; r < R; r++) {
        const known = mine[r]
        const gi = cuts.findIndex((c) => c.round === r)
        if (gi >= 0) {
          const c = cuts[gi]
          // Having played a later round means I got through.
          let pass = Math.max(mine.length, opts.through ?? 0) > r
          if (!pass) {
            opps = opps.map((o) => playOn(o, r - start, sim))
            const owp = average(opps)
            const pts = me.w * 3 + me.t
            const rank = rankIn(sim.gates[gi], pts, owp, rnd)
            c.ranks.push(rank)
            c.owp += owp
            const ok = c.rule.points !== null && pts >= c.rule.points
            if (ok && c.rule.max === null) pass = true
            else if (c.known) pass = (ok || c.known <= (c.rule.top ?? 0)) && rank <= c.known
            else pass = rank <= placesIn(c.rule, sim.gates[gi], pts, rank)
          }
          if (!pass) {
            out = true
            break
          }
          c.pass++
          if (limitless) {
            opps = []
            mePhase = { w: 0, l: 0, t: 0 }
            start = r
          }
        }
        let result: RoundResult
        if (known) result = known.result
        else {
          const x = rnd()
          result = x < cfg.tieRate ? 'tie' : x < cfg.tieRate + (1 - cfg.tieRate) * opts.winRate ? 'win' : 'loss'
        }
        if (result !== 'bye') {
          opps.push((fits[r] ? known?.rival : null) ?? estimatedRival(known ? local[r] : limitless ? mePhase : me, result))
        }
        for (const x of [me, mePhase]) {
          if (scored(result) === 'win') x.w++
          else if (result === 'loss') x.l++
          else x.t++
        }
      }
      if (out) {
        ranks.push(Number.POSITIVE_INFINITY)
        continue
      }
      const owp = average(opps.map((o) => playOn(o, R - start, sim)))
      owpSum += owp
      owpN++
      const points = me.w * 3 + me.t
      let above = 0
      let players = 0
      for (let p = 0; p < sim.count.length; p++) {
        players += sim.count[p]
        if (p > points) above += sim.count[p]
      }
      const rank = rankIn(sim, points, owp, rnd)
      ranks.push(rank)

      // Players in the cut, and whether I am one of them.
      let m = 0
      let made = false
      if (cfg.topCut) {
        if (cfg.cutRule) {
          m = Math.min(players, placesIn(cfg.cutRule, sim, points, rank))
          made = rank <= m
        } else if (opts.topCutType === 'asymmetric') {
          let seen = 0
          let line = 0
          for (let p = sim.count.length - 1; p >= 0; p--) {
            seen += sim.count[p]
            if (seen >= cfg.topCut) {
              line = p
              break
            }
          }
          m = Math.min(Math.max(cfg.cap, cfg.topCut), Math.max(seen, cfg.topCut))
          made = above < cfg.topCut && points >= line && rank <= m
        } else {
          m = Math.min(cfg.topCut, players)
          made = rank <= m
        }
        if (made) inCut++
      }
      for (const k of opts.ks) {
        if (rank <= k) swiss.set(k, swiss.get(k)! + 1)
        if (!cfg.topCut) {
          if (rank <= k) final.set(k, final.get(k)! + 1)
        } else if (made) final.set(k, final.get(k)! + opts.winRate ** winsNeeded(m, rank, k))
        else if (k > m && rank <= k) final.set(k, final.get(k)! + 1)
      }
    }
  }
  if (!total) total = 1
  const spread = (list: number[]): [number, number, number] | null => {
    if (!list.length) return null
    list.sort((a, b) => a - b)
    const q = (x: number) => list[Math.min(list.length - 1, Math.floor(list.length * x))]
    return [q(0.1), q(0.5), q(0.9)]
  }
  const norm = (map: Map<number, number>) => new Map([...map].map(([k, v]) => [k, v / total]))
  return {
    cut: cfg.topCut ? inCut / total : null,
    swiss: norm(swiss),
    final: norm(final),
    rank: spread(ranks),
    owp: owpN ? owpSum / owpN : null,
    gates: cuts.map((c) => ({ round: c.round, pass: c.pass / total, rank: spread(c.ranks), owp: c.ranks.length ? c.owp / c.ranks.length : null })),
    draws: total,
  }
}

/** Places worth showing for a top cut of `size`: the cut itself and each round of the bracket (16 → 16, 8, 4, 2). Without a cut, 8, 4, 2. */
export function placeSteps(size: number | null | undefined): number[] {
  const n = Math.floor(size ?? 0)
  if (n < 2) return [8, 4, 2]
  const out = [n]
  for (let k = 2 ** Math.ceil(log2(n) - 1); k >= 2; k /= 2) if (k < n) out.push(k)
  return out
}

/** Once the top cut is being played only the bracket matters. */
export function bracketChances(size: number, results: readonly RoundResult[], winRate: number, ks: readonly number[]): Map<number, number> {
  let left = 2 ** Math.ceil(log2(Math.max(2, size)))
  let out = false
  for (const r of results) {
    if (r === 'loss') {
      out = true
      break
    }
    left = Math.max(1, left / 2)
  }
  return new Map(ks.map((k) => [k, k >= left ? 1 : out ? 0 : winRate ** Math.round(log2(left / k))]))
}
