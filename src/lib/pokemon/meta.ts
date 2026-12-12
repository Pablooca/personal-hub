/**
 * Road to Birmingham: metagame from Limitless Labs and Day 2 odds. Pure functions.
 *
 *  - aggregate: Day 1 / Day 2 share, conversion and win rate of every archetype in a scope
 *    (the current format or the whole season), plus an automatic tier label.
 *  - outcome: chances of winning / tying one match against an archetype, from the real
 *    matchup counts, optionally corrected with my own practice results (Bayesian blend).
 *  - day2: chance of reaching the Day 2 cut over the Swiss rounds. Round by round the field
 *    drifts from the Day 1 meta to the Day 2 meta (at the bubble you meet what converts).
 */
export type Scope = 'DRI' | 'ALL'

export interface MetaEvent {
  id: string
  name: string
  date: string
  /** Last day, YYYY-MM-DD. */
  end: string
  format: string
  players: number
  day2: number
  /** Real Day 1 structure, from the standings. */
  rounds: number
  cut: number
}
export interface MetaFile {
  source: string
  updated: string
  formats: Record<string, string>
  current: string
  events: MetaEvent[]
  /** ev[eventId] = [players, day2, wins, losses, ties] */
  decks: { id: string; name: string; icons: string[]; ev: Record<string, [number, number, number, number, number]> }[]
  /** mu[scope]["a|b"] = [wins, ties, losses] of a against b */
  mu: Record<Scope, Record<string, [number, number, number]>>
}

export type Tier = 'tier1' | 'tier2' | 'tier3' | 'sleeper' | 'rogue'
export const TIER_LABELS: Record<Tier, string> = { tier1: 'Tier 1', tier2: 'Tier 2', tier3: 'Tier 3', sleeper: 'Sleeper', rogue: 'Rogue' }

export interface MetaDeck {
  id: string
  name: string
  icons: string[]
  players: number
  day2: number
  /** % of Day 1 players. */
  d1: number
  /** % of Day 2 players. */
  d2: number
  /** Projected Day 1 share for Birmingham: recent events weigh more (%). */
  p1: number
  /** Projected Day 2 share (%). */
  p2: number
  /** % of its players that made Day 2. */
  conv: number
  w: number
  l: number
  t: number
  /** Win % with ties as a third of a win (as Limitless Labs shows it). */
  win: number
  tier: Tier
}
export interface MetaScope {
  scope: Scope
  events: MetaEvent[]
  players: number
  day2: number
  /** Average conversion of the field, %. */
  conv: number
  decks: MetaDeck[]
}

export function tierOf(d: Pick<MetaDeck, 'd1' | 'conv' | 'players'>, avgConv: number): Tier {
  if (d.d1 >= 5 && d.conv >= avgConv * 0.9) return 'tier1'
  if (d.players >= 20 && d.conv >= avgConv * 1.2 && d.d1 < 5) return 'sleeper'
  if (d.d1 >= 2) return 'tier2'
  if (d.d1 >= 1) return 'tier3'
  return 'rogue'
}

/** Days for an event to weigh half as much as the latest one. */
export const HALF_LIFE_DAYS = 21

/** Recency weight of each event: 1 for the latest, halving every HALF_LIFE_DAYS before it. */
export function recencyWeights(events: readonly MetaEvent[], halfLife = HALF_LIFE_DAYS): Map<string, number> {
  const last = Math.max(...events.map((e) => Date.parse(`${e.end}T12:00:00Z`)))
  return new Map(events.map((e) => [e.id, 0.5 ** ((last - Date.parse(`${e.end}T12:00:00Z`)) / 86400000 / halfLife)]))
}

export interface Structure {
  rounds: number
  need: number
  /** Events it is based on and how many agree. */
  events: number
  agree: number
  minPlayers: number
  maxPlayers: number
}
/** Day 1 rounds and Day 2 cut seen most often this season (ties go to the latest events). */
export function structureOf(file: MetaFile): Structure {
  const count = new Map<string, number>()
  for (const e of file.events) count.set(`${e.rounds}|${e.cut}`, (count.get(`${e.rounds}|${e.cut}`) ?? 0) + 1)
  const latest = file.events.at(-1)!
  const [key, agree] = [...count].sort((a, b) => b[1] - a[1] || Number(b[0] === `${latest.rounds}|${latest.cut}`) - Number(a[0] === `${latest.rounds}|${latest.cut}`))[0]
  const [rounds, need] = key.split('|').map(Number)
  const same = file.events.filter((e) => e.rounds === rounds && e.cut === need)
  return { rounds, need, events: file.events.length, agree, minPlayers: Math.min(...same.map((e) => e.players)), maxPlayers: Math.max(...same.map((e) => e.players)) }
}

export function aggregate(file: MetaFile, scope: Scope): MetaScope {
  const events = file.events.filter((e) => scope === 'ALL' || e.format === scope)
  const weight = recencyWeights(events)
  const wPlayers = events.reduce((a, e) => a + weight.get(e.id)! * e.players, 0)
  const wDay2 = events.reduce((a, e) => a + weight.get(e.id)! * e.day2, 0)
  const ids = new Set(events.map((e) => e.id))
  let players = 0
  let day2 = 0
  const rows = file.decks
    .map((d) => {
      const x = { players: 0, day2: 0, w: 0, l: 0, t: 0, wp: 0, wd: 0 }
      for (const [ev, v] of Object.entries(d.ev)) {
        if (!ids.has(ev)) continue
        x.wp += weight.get(ev)! * v[0]
        x.wd += weight.get(ev)! * v[1]
        x.players += v[0]
        x.day2 += v[1]
        x.w += v[2]
        x.l += v[3]
        x.t += v[4]
      }
      players += x.players
      day2 += x.day2
      return { id: d.id, name: d.name, icons: d.icons, ...x }
    })
    .filter((d) => d.players > 0)
  const conv = players ? (day2 / players) * 100 : 0
  const decks = rows
    .map((d) => {
      const n = d.w + d.l + d.t
      const { wp, wd, ...rest } = d
      const base = { ...rest, p1: wPlayers ? (wp / wPlayers) * 100 : 0, p2: wDay2 ? (wd / wDay2) * 100 : 0, d1: (d.players / players) * 100, d2: day2 ? (d.day2 / day2) * 100 : 0, conv: (d.day2 / d.players) * 100, win: n ? ((d.w + d.t / 3) / n) * 100 : 0 }
      return { ...base, tier: d.id === 'other' ? ('rogue' as Tier) : tierOf(base, conv) }
    })
    .sort((a, b) => b.p1 - a.p1 || b.players - a.players || a.name.localeCompare(b.name))
  return { scope, events, players, day2, conv, decks }
}

// ---------------------------------------------------------------- one match
export interface Outcome {
  win: number
  tie: number
  loss: number
  /** Games behind it: meta + mine. */
  games: number
  mine: number
}
export interface Record3 {
  w: number
  t: number
  l: number
}
/** Weight of the meta data, in games, when blending in my own results. */
export const PRIOR_GAMES = 12
const MIN_META_GAMES = 10

/**
 * Chances of one match of `deck` against `rival`. The real matchup counts are used when
 * there are at least 10 games; otherwise the deck's overall record. My own results move it
 * as if the meta were worth PRIOR_GAMES games (so 12 games of mine weigh as much as the meta).
 */
export function outcome(file: MetaFile, scope: Scope, deck: MetaDeck | null, rival: string, mine: Record3 | null = null): Outcome {
  const m = deck ? file.mu[scope][`${deck.id}|${rival}`] : undefined
  const n = m ? m[0] + m[1] + m[2] : 0
  let prior: [number, number, number]
  if (m && n >= MIN_META_GAMES) prior = [m[0] / n, m[1] / n, m[2] / n]
  else if (deck && deck.w + deck.l + deck.t) {
    const all = deck.w + deck.l + deck.t
    prior = [deck.w / all, deck.t / all, deck.l / all]
  } else prior = [0.43, 0.14, 0.43]
  if (deck && rival === deck.id) prior = [(prior[0] + prior[2]) / 2, prior[1], (prior[0] + prior[2]) / 2]
  const k = PRIOR_GAMES
  const mineN = mine ? mine.w + mine.t + mine.l : 0
  const total = k + mineN
  return {
    win: (prior[0] * k + (mine?.w ?? 0)) / total,
    tie: (prior[1] * k + (mine?.t ?? 0)) / total,
    loss: (prior[2] * k + (mine?.l ?? 0)) / total,
    games: n + mineN,
    mine: mineN,
  }
}

/** Expected win % (ties as a third) against a field of shares (summing to 100). */
export function fieldWin(outcomes: Map<string, Outcome>, shares: Map<string, number>): number {
  let s = 0
  let w = 0
  for (const [id, share] of shares) {
    const o = outcomes.get(id)
    if (!o) continue
    s += share * (o.win + o.tie / 3)
    w += share
  }
  return w ? (s / w) * 100 : 0
}

// ---------------------------------------------------------------- Day 2
export interface RoundOdds {
  win: number
  tie: number
}

/** Chance of ending with at least `need` points (3 per win, 1 per tie) over the rounds given. */
export function reachChance(rounds: readonly RoundOdds[], need: number): number {
  let dist = new Map<number, number>([[0, 1]])
  for (const r of rounds) {
    const next = new Map<number, number>()
    for (const [pts, p] of dist) {
      const bump = (d: number, q: number) => q > 0 && next.set(pts + d, (next.get(pts + d) ?? 0) + p * q)
      bump(3, r.win)
      bump(1, r.tie)
      bump(0, 1 - r.win - r.tie)
    }
    dist = next
  }
  let s = 0
  for (const [pts, p] of dist) if (pts >= need) s += p
  return s
}

/** Field met in round `i` of `rounds`: projected Day 1 shares in the first, Day 2 shares in the last. */
export function fieldAt(meta: MetaScope, i: number, rounds: number): Map<string, number> {
  const a = rounds > 1 ? i / (rounds - 1) : 0
  return new Map(meta.decks.map((d) => [d.id, (1 - a) * d.p1 + a * d.p2]))
}

export interface Day2Result {
  chance: number
  /** Expected win % against the Day 1 field. */
  fieldWin: number
  /** Per rival, best to worst: chances, share and how much it moves my Day 2 odds. */
  rivals: { deck: MetaDeck; o: Outcome; share: number; impact: number }[]
}

/**
 * Day 2 odds of `deck` with `mine` = my results per rival archetype. `impact` of a rival is
 * how many points of Day 2 chance I gain (or lose) because of that matchup, compared with
 * playing it at my average against the field.
 */
export function day2(file: MetaFile, meta: MetaScope, deck: MetaDeck | null, mine: Map<string, Record3>, rounds = 8, need = 16, fieldsIn?: Map<string, number>[]): Day2Result {
  const outcomes = new Map(meta.decks.map((r) => [r.id, outcome(file, meta.scope, deck, r.id, mine.get(r.id) ?? null)]))
  const fields = fieldsIn ?? Array.from({ length: rounds }, (_, i) => fieldAt(meta, i, rounds))
  rounds = fields.length
  const roundOdds = (override?: { id: string; o: RoundOdds }) =>
    fields.map((f) => {
      let win = 0
      let tie = 0
      let sum = 0
      for (const [id, share] of f) {
        const o = override?.id === id ? override.o : outcomes.get(id)!
        win += share * o.win
        tie += share * o.tie
        sum += share
      }
      return { win: win / sum, tie: tie / sum }
    })
  const base = roundOdds()
  const chance = reachChance(base, need)
  const avg = { win: base.reduce((a, r) => a + r.win, 0) / rounds, tie: base.reduce((a, r) => a + r.tie, 0) / rounds }
  const d1 = new Map(meta.decks.map((d) => [d.id, d.p1]))
  const rivals = meta.decks
    .filter((r) => r.p1 >= 0.3 || mine.has(r.id))
    .map((r) => ({ deck: r, o: outcomes.get(r.id)!, share: r.p1, impact: (chance - reachChance(roundOdds({ id: r.id, o: avg }), need)) * 100 }))
    .sort((a, b) => b.o.win + b.o.tie / 3 - (a.o.win + a.o.tie / 3) || b.share - a.share)
  return { chance, fieldWin: fieldWin(outcomes, d1), rivals }
}

// ---------------------------------------------------------------- Meta Velocity
export interface Velocity {
  /** Day 1 share in each event of the scope, oldest first (%). */
  series: number[]
  /** Share in the latest event minus the average of the earlier ones, in points. */
  delta: number
}

/** How popularity moves: share event by event and the jump of the latest event. */
export function velocity(file: MetaFile, scope: Scope): Map<string, Velocity> {
  const events = file.events.filter((e) => scope === 'ALL' || e.format === scope)
  const out = new Map<string, Velocity>()
  for (const d of file.decks) {
    const series = events.map((e) => (e.players ? ((d.ev[e.id]?.[0] ?? 0) / e.players) * 100 : 0))
    const prev = series.slice(0, -1)
    const delta = prev.length ? series.at(-1)! - prev.reduce((a, b) => a + b, 0) / prev.length : 0
    out.set(d.id, { series, delta })
  }
  return out
}
