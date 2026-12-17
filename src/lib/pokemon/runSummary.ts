/** What a tournament run says afterwards: turn order, die rolls, Op Win % and the rounds that decided it. Pure. */
import type { TournamentRound } from '../types'
import type { Gate, SimConfig } from './simulate.ts'
import { chances, currentOwp, recordComplete, type FieldSim, type MyRound } from './standings.ts'
import { addResult, emptyTally, recordText, wasPlayed, type Tally } from './stats.ts'

export const toMine = (rounds: readonly TournamentRound[]): MyRound[] => rounds.map((r) => ({ result: r.result, rival: r.opponent_record ?? null }))

export const owpText = (v: number) => `${(v * 100).toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`

export interface RunSummary {
  /** Games won and lost going first / second. */
  first: Tally
  second: Tally
  dice: { won: number; known: number }
  owp: number | null
  /** Some opponent's record was not noted, or not up to the end: the Op Win % is an estimate. */
  approx: boolean
}

/** `gates`: phase cuts, so an opponent who did not go on counts as complete. */
export function runSummary(rounds: readonly TournamentRound[], gates: readonly Pick<Gate, 'round' | 'rule'>[] = []): RunSummary {
  const out: RunSummary = { first: emptyTally(), second: emptyTally(), dice: { won: 0, known: 0 }, owp: null, approx: false }
  for (const r of rounds) {
    if (!wasPlayed(r)) continue
    const games = r.games.filter((g) => g.first !== null && g.first !== undefined)
    for (const g of games) addResult(g.first ? out.first : out.second, g.result)
    // Round noted without its games.
    if (!r.games.length && r.went_first !== null) addResult(r.went_first ? out.first : out.second, r.result)
    if (r.won_dice !== null) {
      out.dice.known++
      if (r.won_dice) out.dice.won++
    }
  }
  const swiss = rounds.filter((r) => r.phase === 'swiss').sort((a, b) => a.number - b.number)
  out.owp = currentOwp(toMine(swiss))
  out.approx = swiss.some((r) => r.result !== 'bye' && !(r.opponent_record && recordComplete(r.opponent_record, swiss.length, gates)))
  return out
}

/** The summary as label and value, without what was not noted. With records missing, the Op Win % is not mine to give: see the simulated one. */
export function summaryStats(s: RunSummary, tcg: boolean): { label: string; value: string }[] {
  const n = (t: Tally) => t.w + t.l + t.t
  const out = []
  if (tcg && n(s.first)) out.push({ label: 'Saliendo 1.º', value: recordText(s.first) })
  if (tcg && n(s.second)) out.push({ label: 'Saliendo 2.º', value: recordText(s.second) })
  if (tcg && s.dice.known) out.push({ label: 'Dados ganados', value: `${s.dice.won} de ${s.dice.known}` })
  if (s.owp !== null && !s.approx) out.push({ label: 'Op Win %', value: owpText(s.owp) })
  return out
}

/**
 * Chance of making the top cut (or the Top 8 without one) before the first round and after each one.
 * Opponents count as they were then: what I noted later would give away the ending.
 */
export function chancePath(cfg: SimConfig, field: readonly FieldSim[], results: readonly MyRound['result'][], winRate: number): number[] {
  const mine = results.map((result) => ({ result, rival: null }))
  return Array.from({ length: Math.min(cfg.rounds, mine.length) + 1 }, (_, n) => {
    // Right at the end of a phase, having played the next round means I had got through.
    const c = chances(cfg, field, mine.slice(0, n), { winRate, ks: [8], topCutType: cfg.topCutType, draws: 3000, through: mine.length > n && (cfg.gates ?? []).some((g) => g.round === n) ? n + 1 : undefined })
    return c.cut ?? c.final.get(8)!
  })
}

/** The rounds that moved the chances the most (index of the round), biggest first. */
export function turningPoints(path: readonly number[], max = 2, min = 0.1): { index: number; from: number; to: number }[] {
  return path
    .slice(1)
    .map((to, index) => ({ index, from: path[index], to }))
    .filter((s) => Math.abs(s.to - s.from) >= min)
    .sort((a, b) => Math.abs(b.to - b.from) - Math.abs(a.to - a.from))
    .slice(0, max)
}
