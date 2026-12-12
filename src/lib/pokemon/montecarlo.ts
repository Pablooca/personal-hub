/**
 * Monte Carlo of the Swiss rounds of Day 1. Each simulated tournament plays `rounds` rounds;
 * the opponent of every round is drawn from the field expected in that round and the result
 * from the real matchup odds. Seeded, so the same inputs always give the same numbers.
 */
import type { Outcome } from './meta'

export interface McInput {
  /** Field per round: archetype id → share (any scale). */
  fields: Map<string, number>[]
  outcomes: Map<string, Outcome>
  need: number
  /** Points for a comfortable Day 2 (e.g. 7-1-1). */
  comfy: number
  sims?: number
  seed?: number
}
export interface McResult {
  sims: number
  day2: number
  comfy: number
  meanPoints: number
  sdPoints: number
  /** Share of tournaments ending with each number of points. */
  points: number[]
  /** Most frequent final records, "6-2-0" → share. */
  records: { record: string; share: number; day2: boolean }[]
}

/** Small, fast, seedable PRNG (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function monteCarlo({ fields, outcomes, need, comfy, sims = 10000, seed = 2027 }: McInput): McResult {
  const rand = rng(seed)
  // Cumulative tables per round for fast sampling.
  const tables = fields.map((f) => {
    const ids: string[] = []
    const cum: number[] = []
    let s = 0
    for (const [id, share] of f) {
      if (share <= 0 || !outcomes.has(id)) continue
      s += share
      ids.push(id)
      cum.push(s)
    }
    return { ids, cum, total: s }
  })
  const rounds = fields.length
  const points = new Array<number>(rounds * 3 + 1).fill(0)
  const recs = new Map<string, number>()
  let made = 0
  let easy = 0
  let sum = 0
  let sq = 0
  for (let n = 0; n < sims; n++) {
    let w = 0
    let t = 0
    for (const tab of tables) {
      if (!tab.ids.length) continue
      const x = rand() * tab.total
      let lo = 0
      let hi = tab.cum.length - 1
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (tab.cum[mid] < x) lo = mid + 1
        else hi = mid
      }
      const o = outcomes.get(tab.ids[lo])!
      const r = rand()
      if (r < o.win) w++
      else if (r < o.win + o.tie) t++
    }
    const pts = w * 3 + t
    points[pts]++
    sum += pts
    sq += pts * pts
    if (pts >= need) made++
    if (pts >= comfy) easy++
    const key = `${w}-${rounds - w - t}-${t}`
    recs.set(key, (recs.get(key) ?? 0) + 1)
  }
  const mean = sum / sims
  return {
    sims,
    day2: made / sims,
    comfy: easy / sims,
    meanPoints: mean,
    sdPoints: Math.sqrt(Math.max(0, sq / sims - mean * mean)),
    points: points.map((c) => c / sims),
    records: [...recs]
      .map(([record, c]) => {
        const [w, , t] = record.split('-').map(Number)
        return { record, share: c / sims, day2: w * 3 + t >= need }
      })
      .sort((a, b) => b.share - a.share),
  }
}

/**
 * Volatility: how polarised the matchups are. Weighted standard deviation of the expected
 * win % (ties a third) across the field, in points. Below ~10 the deck plays everyone even;
 * above ~18 results depend mostly on pairings.
 */
export function volatility(outcomes: Map<string, Outcome>, shares: Map<string, number>): number {
  let s = 0
  let w = 0
  for (const [id, share] of shares) {
    const o = outcomes.get(id)
    if (!o || share <= 0) continue
    s += share * (o.win + o.tie / 3)
    w += share
  }
  if (!w) return 0
  const mean = s / w
  let v = 0
  for (const [id, share] of shares) {
    const o = outcomes.get(id)
    if (!o || share <= 0) continue
    v += share * (o.win + o.tie / 3 - mean) ** 2
  }
  return Math.sqrt(v / w) * 100
}

/**
 * A projected field: some archetypes pinned to the share I expect (%), the rest scaled so
 * the whole adds up to 100.
 */
export function projectField(base: Map<string, number>, pinned: Map<string, number>): Map<string, number> {
  const pinnedSum = [...pinned.values()].reduce((a, b) => a + b, 0)
  let rest = 0
  for (const [id, s] of base) if (!pinned.has(id)) rest += s
  const k = rest > 0 ? Math.max(0, 100 - pinnedSum) / rest : 0
  return new Map([...base].map(([id, s]) => [id, pinned.has(id) ? pinned.get(id)! : s * k]))
}
