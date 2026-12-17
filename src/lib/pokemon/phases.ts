/** Multi-phase Swiss: which phase a round belongs to, who advances, and how to say it. Pure. */
import type { AdvanceRule, MatchFormat, SwissPhase, Tournament } from '../types'

export interface PhaseSpan extends Omit<SwissPhase, 'rounds'> {
  index: number
  /** null = unknown length (single phase without a set number of rounds). */
  rounds: number | null
  /** First and last round number (1-based, continuous across phases). */
  from: number
  to: number | null
}

/** The Swiss phases of a tournament; a plain tournament is one phase. */
export function swissPhases(t: Pick<Tournament, 'swiss_phases' | 'swiss_rounds' | 'swiss_format'>): PhaseSpan[] {
  const list = t.swiss_phases ?? []
  if (list.length < 2) {
    const one = list[0]
    const rounds = one?.rounds ?? t.swiss_rounds
    return [{ index: 0, rounds, format: one?.format ?? t.swiss_format, advance: one?.advance ?? null, from: 1, to: rounds }]
  }
  let from = 1
  return list.map((p, index) => {
    const span = { ...p, index, from, to: from + p.rounds - 1 }
    from += p.rounds
    return span
  })
}

/** How this event counts Op Win %: online ones are played on Limitless, which counts each phase on its own. */
export const owpRuleOf = (t: Pick<Tournament, 'mode' | 'swiss_phases' | 'swiss_rounds' | 'swiss_format'>) => ({ limitless: t.mode === 'online', starts: swissPhases(t).map((p) => p.from - 1), rounds: t.swiss_rounds ?? 30 })

export const isMultiPhase = (t: Pick<Tournament, 'swiss_phases'>) => (t.swiss_phases?.length ?? 0) > 1

/** Phase of Swiss round `number`; rounds past the end belong to the last phase. */
export function phaseOf(t: Pick<Tournament, 'swiss_phases' | 'swiss_rounds' | 'swiss_format'>, number: number): PhaseSpan {
  const list = swissPhases(t)
  return list.find((p) => p.to === null || number <= p.to) ?? list[list.length - 1]
}

export const swissFormatOf = (t: Pick<Tournament, 'swiss_phases' | 'swiss_rounds' | 'swiss_format'>, number: number): MatchFormat => phaseOf(t, number).format

export const totalRounds = (phases: readonly Pick<SwissPhase, 'rounds'>[]) => phases.reduce((a, p) => a + p.rounds, 0)

/** Places a rule gives when `withPoints` players reach its points: "points or more (max M) OR top N, whichever is higher". */
export const placesFor = (rule: AdvanceRule, withPoints: number): number => Math.max(rule.points === null ? 0 : Math.min(withPoints, rule.max ?? Infinity), rule.top ?? 0)

/** How many players advance: "points or more (max M) OR top N, whichever is higher". `standings` = points of every player still in. */
export function advancing(rule: AdvanceRule, standings: readonly number[]): number {
  return Math.min(standings.length, placesFor(rule, rule.points === null ? 0 : standings.filter((p) => p >= rule.points!).length))
}

/**
 * Where my points leave me against a rule:
 *  - 'in': the points alone qualify (and no cap can leave me out),
 *  - 'maybe': it depends on the rest (the top N, or the cap on the points),
 *  - 'out': nothing in the rule can include me — only when it is points-only.
 */
export function standing(rule: AdvanceRule, points: number): 'in' | 'maybe' | 'out' {
  if (rule.points !== null && points >= rule.points) return rule.max === null ? 'in' : 'maybe'
  if (rule.top !== null) return 'maybe'
  return rule.points === null ? 'maybe' : 'out'
}

/** "16 puntos o más, o el top 8 (lo que sea mayor)", "24 puntos o más (máx. 8), o el top 8…", "el top 8". */
export function ruleText(rule: AdvanceRule): string {
  const pts = rule.points !== null ? `${rule.points} puntos o más${rule.max !== null ? ` (máx. ${rule.max})` : ''}` : ''
  const top = rule.top !== null ? `el top ${rule.top}` : ''
  if (pts && top) return `${pts}, o ${top} si son más`
  return pts || top
}

const phaseText = (p: Pick<SwissPhase, 'rounds' | 'format' | 'advance'>) => `${p.rounds} ${p.format.toUpperCase()}${p.advance?.points ? ` (${p.advance.points} pts)` : p.advance?.top ? ` (top ${p.advance.top})` : ''}`
type Shape = Pick<Tournament, 'swiss_phases' | 'swiss_rounds' | 'swiss_format' | 'has_top_cut' | 'top_cut_type' | 'top_cut_size' | 'top_cut_format' | 'final_format'>
/** "8 BO1 (16 pts) + 3 BO1 (24 pts) · Top 8 BO3". */
export function structureText(t: Shape): string {
  const cut = t.has_top_cut ? `Top ${t.top_cut_size ?? '—'}${t.top_cut_type === 'asymmetric' ? ' asimétrico' : ''}${t.top_cut_format ? ` ${t.top_cut_format.toUpperCase()}` : ''}${t.final_format && t.final_format !== t.top_cut_format ? `, final ${t.final_format.toUpperCase()}` : ''}` : 'sin Top Cut'
  return `${isMultiPhase(t) ? t.swiss_phases.map(phaseText).join(' + ') : `${t.swiss_rounds} ${t.swiss_format.toUpperCase()}`} · ${cut}`
}
/** Different structures already played, the most recent of each first: ready to copy into a new tournament. */
export function structuresOf<T extends Shape & Pick<Tournament, 'id' | 'date' | 'game'>>(tournaments: readonly T[], game: Tournament['game'], except?: string): T[] {
  const seen = new Set<string>()
  return [...tournaments]
    .filter((t) => t.game === game && t.id !== except && !!t.swiss_rounds)
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((t) => {
      const rules = isMultiPhase(t) ? t.swiss_phases.map((p) => [p.rounds, p.format, p.advance?.points, p.advance?.top, p.advance?.max]) : [t.swiss_rounds, t.swiss_format]
      const key = JSON.stringify([rules, t.has_top_cut && [t.top_cut_type, t.top_cut_size, t.top_cut_format, t.final_format ?? t.top_cut_format]])
      return !seen.has(key) && !!seen.add(key)
    })
}

export const emptyRule = (): AdvanceRule => ({ points: null, top: null, max: null })
export const hasRule = (r: AdvanceRule | null): r is AdvanceRule => r !== null && (r.points !== null || r.top !== null)

/** Rule-preserving cleanup before saving: positive integers only, no empty rules, at most 5 phases. */
export function cleanPhases(list: readonly SwissPhase[]): SwissPhase[] {
  const int = (n: number | null) => (n === null || !Number.isFinite(n) || n <= 0 ? null : Math.floor(n))
  return list
    .slice(0, 5)
    .filter((p) => int(p.rounds))
    .map((p) => {
      const advance = p.advance && { points: int(p.advance.points), top: int(p.advance.top), max: int(p.advance.max) }
      return { rounds: int(p.rounds)!, format: p.format, advance: hasRule(advance) ? advance : null, ...(int(p.advanced ?? null) ? { advanced: int(p.advanced ?? null) } : {}) }
    })
}
