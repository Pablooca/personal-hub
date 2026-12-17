/** Expected chance of winning a round, from my own matches. Pure. */
import type { Match } from './stats.ts'

/** Matches at 50 % added to mine, so a handful of games does not say too much. */
const PRIOR = 20

export interface ExpectedWin {
  /** Percentage to use, 10–90. */
  pct: number
  /** Matches with a winner behind it, and the raw percentage. */
  n: number
  raw: number | null
}
export function expectedWin(ms: readonly Match[]): ExpectedWin {
  const w = ms.filter((m) => m.r.result === 'win').length
  const n = w + ms.filter((m) => m.r.result === 'loss').length
  return { pct: Math.min(90, Math.max(10, Math.round(((w + PRIOR / 2) / (n + PRIOR)) * 100))), n, raw: n ? Math.round((w / n) * 100) : null }
}
