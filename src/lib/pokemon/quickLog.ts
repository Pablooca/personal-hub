/**
 * Road to Birmingham quick log: loss reasons, one-tap scores and the preparation dashboard.
 * Pure: the view turns matches and tournament rounds into `LogEntry` and reads the stats here.
 */
import type { GameCause, MatchFormat, MatchSession, RoundGame, TournamentCategory } from '../types'

export const LOSS_REASONS = [
  ['misplay', 'Misplay propio'],
  ['brick', 'Brick / Mala mano'],
  ['matchup', 'Mal matchup'],
  ['rng', 'RNG / Varianza'],
  ['time', 'Mala gestión del tiempo'],
  ['tech', 'Mala decisión de tech / build'],
  ['unknown', 'No conocía el matchup'],
  ['concede', 'Concedo yo'],
] as const
export type LossReason = (typeof LOSS_REASONS)[number][0]
/** Tag of a win: the rival conceded (stored in `reasons`, like the loss reasons). */
export const RIVAL_CONCEDES = 'opp_concede'
const LABEL = new Map<string, string>([...LOSS_REASONS, [RIVAL_CONCEDES, 'El rival concede']])
/** Reasons that are on me (play or list), not on the pairing or the luck. */
export const OWN_REASONS: ReadonlySet<string> = new Set(['misplay', 'brick', 'time', 'tech', 'unknown'])

export const reasonLabel = (r: string) => LABEL.get(r) ?? r
export const isBuiltIn = (r: string) => LABEL.has(r)

/** Old single tag (before the quick log) as the new reasons. */
const LEGACY: Record<Exclude<GameCause, ''>, string> = {
  brick: 'brick',
  mulligan: 'brick',
  misplay: 'misplay',
  prized: 'rng',
  godhand: 'rng',
  outplayed: 'Rival jugó mejor',
}

/** Loss reasons of a match or round; old rows only have `cause`. */
export function reasonsOf(r: { reasons?: string[] | null; cause?: GameCause | null }): string[] {
  if (r.reasons?.length) return r.reasons
  return r.cause ? [LEGACY[r.cause]] : []
}

/** The old single tag kept in sync, so the Entreno analysis keeps reading it. */
export function causeFor(reasons: readonly string[], previous: GameCause = ''): GameCause {
  if (reasons.includes('misplay')) return 'misplay'
  if (reasons.includes('brick')) return previous === 'mulligan' ? 'mulligan' : 'brick'
  return previous && reasons.includes(LEGACY[previous]) ? previous : ''
}

/** Reasons that fit the result: loss reasons on a loss, only «El rival concede» on a win, none on a tie. */
export function fitReasons(result: RoundGame['result'], reasons: readonly string[]): string[] {
  if (result === 'loss') return reasons.filter((r) => r !== RIVAL_CONCEDES)
  return result === 'win' && reasons.includes(RIVAL_CONCEDES) ? [RIVAL_CONCEDES] : []
}

/** «Mulligans: yo 2 · rival 1»; '' when nobody took one. */
export const mullText = (mine: number, rival: number) => (mine || rival ? `Mulligans: yo ${mine} · rival ${rival}` : '')

/** Clean a custom reason typed by hand. */
export const cleanReason = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 40)

// ------------------------------------------------------------------ sessions
export const SESSIONS: { value: Exclude<MatchSession, ''>; label: string }[] = [
  { value: 'testing', label: 'Testing' },
  { value: 'local', label: 'Liga/Local' },
  { value: 'online', label: 'Online' },
  { value: 'tournament', label: 'Torneo' },
]
export const sessionLabel = (s: MatchSession) => SESSIONS.find((x) => x.value === s)?.label ?? 'Testing'
/** A loose match without session was logged before it existed: practice. */
export const matchSession = (s: MatchSession | undefined | null): Exclude<MatchSession, ''> => s || 'testing'
/** Session of a tournament round, from the kind of event. */
export function tournamentSession(category: TournamentCategory, mode: 'in_person' | 'online'): Exclude<MatchSession, ''> {
  if (category === 'online' || mode === 'online') return 'online'
  if (category === 'league_challenge' || category === 'league_cup' || category === 'local') return 'local'
  return 'tournament'
}

// -------------------------------------------------------------------- scores
export type Score = 'W' | 'L' | 'T' | '2-0' | '2-1' | '1-2' | '0-2' | '1-1'
export const BO1_SCORES: Score[] = ['W', 'L', 'T']
export const BO3_SCORES: Score[] = ['2-0', '2-1', '1-2', '0-2', '1-1']

export const resultOfScore = (s: Score): RoundGame['result'] => (s === 'W' || s === '2-0' || s === '2-1' ? 'win' : s === 'L' || s === '1-2' || s === '0-2' ? 'loss' : 'tie')

/** Games of a score; who went first is only known for game 1. */
export function gamesOfScore(s: Score, first: boolean | null): RoundGame[] {
  const seq: RoundGame['result'][] =
    s === 'W' ? ['win'] : s === 'L' ? ['loss'] : s === 'T' ? ['tie'] : s === '2-0' ? ['win', 'win'] : s === '2-1' ? ['win', 'loss', 'win'] : s === '1-2' ? ['loss', 'win', 'loss'] : s === '0-2' ? ['loss', 'loss'] : ['win', 'loss']
  return seq.map((result, i) => ({ result, first: i === 0 ? first : null }))
}

/** Score of saved games (null when they don't fit a quick score, e.g. a BO3 decided by time 1-0). */
export function scoreOf(format: MatchFormat, result: RoundGame['result'], games: readonly RoundGame[]): Score | null {
  if (format === 'bo1') return result === 'win' ? 'W' : result === 'loss' ? 'L' : 'T'
  const w = games.filter((g) => g.result === 'win').length
  const l = games.filter((g) => g.result === 'loss').length
  const s = `${w}-${l}` as Score
  return BO3_SCORES.includes(s) && resultOfScore(s) === result ? s : null
}

// ----------------------------------------------------------------- dashboard
export interface LogEntry {
  key: string
  source: 'match' | 'round'
  id: string
  date: string
  created: string
  deckId: string | null
  format: MatchFormat
  result: RoundGame['result']
  games: RoundGame[]
  first: boolean | null
  session: Exclude<MatchSession, ''>
  /** Rival archetype key (Labs id or custom name); '' = unknown. */
  rival: string
  rivalName: string
  rivalIcons: string[]
  reasons: string[]
  lesson: string
  /** Mulligans: mine and the rival's. */
  mulls: number
  oppMulls: number
  tournamentId: string | null
  round: number | null
}

export interface Rec {
  w: number
  l: number
  t: number
}
const empty = (): Rec => ({ w: 0, l: 0, t: 0 })
const add = (r: Rec, res: RoundGame['result']) => {
  r[res === 'win' ? 'w' : res === 'loss' ? 'l' : 't']++
}
export const games = (r: Rec) => r.w + r.l + r.t
/** Plain win % (ties count as not won); null without games. */
export const winRate = (r: Rec) => (games(r) ? (r.w / games(r)) * 100 : null)
export const recText = (r: Rec) => `${r.w}-${r.l}-${r.t}`

export interface MatchupRow {
  rival: string
  name: string
  icons: string[]
  rec: Rec
  rate: number | null
  /** Most frequent loss reason in this matchup and how many losses carry it. */
  top: { reason: string; n: number } | null
}
export interface Dashboard {
  all: Rec
  bo1: Rec
  bo3: Rec
  first: Rec
  second: Rec
  matchups: MatchupRow[]
  losses: number
  /** Losses with at least one reason. */
  tagged: number
  reasons: { reason: string; n: number; share: number }[]
}

export function dashboard(entries: readonly LogEntry[]): Dashboard {
  const d: Dashboard = { all: empty(), bo1: empty(), bo3: empty(), first: empty(), second: empty(), matchups: [], losses: 0, tagged: 0, reasons: [] }
  const mus = new Map<string, MatchupRow & { counts: Map<string, number> }>()
  const counts = new Map<string, number>()
  for (const e of entries) {
    add(d.all, e.result)
    add(e.format === 'bo1' ? d.bo1 : d.bo3, e.result)
    if (e.first !== null) add(e.first ? d.first : d.second, e.result)
    const k = e.rival || '?'
    const m = mus.get(k) ?? { rival: e.rival, name: e.rival ? e.rivalName : 'Sin identificar', icons: e.rivalIcons, rec: empty(), rate: null, top: null, counts: new Map() }
    add(m.rec, e.result)
    mus.set(k, m)
    if (e.result !== 'loss') continue
    d.losses++
    if (e.reasons.length) d.tagged++
    for (const r of new Set(e.reasons)) {
      counts.set(r, (counts.get(r) ?? 0) + 1)
      m.counts.set(r, (m.counts.get(r) ?? 0) + 1)
    }
  }
  const top = (c: Map<string, number>) => [...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  d.matchups = [...mus.values()]
    .map(({ counts: c, ...m }) => {
      const t = top(c)[0]
      return { ...m, rate: winRate(m.rec), top: t ? { reason: t[0], n: t[1] } : null }
    })
    .sort((a, b) => games(b.rec) - games(a.rec) || (a.rate ?? 0) - (b.rate ?? 0) || a.name.localeCompare(b.name))
  d.reasons = top(counts).map(([reason, n]) => ({ reason, n, share: d.losses ? (n / d.losses) * 100 : 0 }))
  return d
}

/** Heatmap tone of a win rate: red under 45 %, amber up to 55 %, green above. */
export function tone(rate: number | null): 'bad' | 'warn' | 'good' | 'none' {
  if (rate === null) return 'none'
  return rate < 45 ? 'bad' : rate <= 55 ? 'warn' : 'good'
}

export type Range = '7' | '30' | 'training' | 'all'
export interface Filters {
  deck: string
  session: '' | Exclude<MatchSession, ''>
  range: Range
}
export function applyFilters(entries: readonly LogEntry[], f: Filters, today: string, trainingStart: string, minus: (day: string, n: number) => string): LogEntry[] {
  const from = f.range === 'all' ? '' : f.range === 'training' ? trainingStart : minus(today, Number(f.range) - 1)
  return entries.filter((e) => (!f.deck || e.deckId === f.deck) && (!f.session || e.session === f.session) && e.date >= from)
}

/** Live record of a tournament (rounds in order). */
export function liveRecord(entries: readonly LogEntry[]): Rec & { rate: number | null } {
  const r = empty()
  for (const e of entries) add(r, e.result)
  return { ...r, rate: winRate(r) }
}
