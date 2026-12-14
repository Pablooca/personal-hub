/**
 * Study of one archetype from real tournament results (Limitless): which cards are core, which
 * are techs and what they change, the matchup spread from every round played and the lists
 * with the best results. Pure; the data comes from scripts/build-lucario-data.mjs.
 */
import type { DeckSection } from './deck.ts'

export type RoundRes = 'W' | 'L' | 'T'
export interface StudyRound {
  r: number
  /** Swiss phase (1 = Day 1, 2 = Day 2) or top cut (3+ online, 'cut' rounds in person). */
  ph: number
  res: RoundRes
  /** Rival archetype id; null when unknown. */
  deck: string | null
  opp: string
  /** Games score when known ("2-1"). */
  score?: string
  /** No rival: a bye (W) or a round lost for registering late (L). Left out of every rate. */
  bye?: true
  /** Rival's id on Limitless (player number in person, username online). */
  oid?: string
}
/** [count, name, set, number, section] */
export type StudyCard = [number, string, string, string, DeckSection]
export interface StudyList {
  id: string
  ev: string
  player: string
  country: string
  place: number | null
  w: number
  l: number
  t: number
  /** How far it went: top cut, Day 2 (in person) or neither. */
  stage: 'top' | 'day2' | null
  /** Archetype id on Limitless (mega-lucario-ex, lucario-hariyama). */
  variant: string
  cards: StudyCard[]
  /** Player id on Limitless (see listUrl). */
  pid: string
  rounds: StudyRound[]
}
export interface StudyEvent {
  id: string
  kind: 'regional' | 'online'
  name: string
  date: string // YYYY-MM-DD
  players: number
}

/** A decklist on Limitless: Labs for in-person events, Limitless Play for online ones. */
export const listUrl = (e: Pick<StudyEvent, 'id' | 'kind'>, player: string) =>
  e.kind === 'regional' ? `https://labs.limitlesstcg.com/${e.id}/player/${player}/decklist` : `https://play.limitlesstcg.com/tournament/${e.id}/player/${encodeURIComponent(player)}/decklist`
export const eventUrl = (e: Pick<StudyEvent, 'id' | 'kind'>) => (e.kind === 'regional' ? `https://labs.limitlesstcg.com/${e.id}/standings` : `https://play.limitlesstcg.com/tournament/${e.id}/standings`)
export interface StudyFile {
  updated: string
  format: string
  decks: Record<string, { name: string; icons: string[] }>
  events: StudyEvent[]
  lists: StudyList[]
}

export interface Tally {
  w: number
  l: number
  t: number
}
export const games = (x: Tally) => x.w + x.l + x.t
/** Win rate with ties as half a win; null without games. */
export const winRate = (x: Tally): number | null => (games(x) ? (x.w + x.t / 2) / games(x) : null)
const add = (x: Tally, r: RoundRes) => (r === 'W' ? x.w++ : r === 'L' ? x.l++ : x.t++)
const played = (l: StudyList) => l.rounds.filter((r) => !r.bye)

/** Record of every round played by these lists (byes left out). */
export function overall(lists: readonly StudyList[]): Tally {
  const out = { w: 0, l: 0, t: 0 }
  for (const l of lists) for (const r of played(l)) add(out, r.res)
  return out
}

// ------------------------------------------------------------------- cards
export interface CardRow {
  name: string
  section: DeckSection
  /** Lists that play it. */
  lists: number
  share: number
  avg: number
  /** Most common count and the share of the lists playing it with that count. */
  mode: number
  modeShare: number
  /** Count → lists. */
  counts: Record<number, number>
  /** Each print played (set + number), most played first. */
  prints: PrintRow[]
}
export interface PrintRow {
  set: string
  number: string
  /** Lists that play this print (some play two prints of one name). */
  lists: number
  /** Share of the lists that play the card. */
  share: number
  /** Most common count of this print. */
  mode: number
}

/** Every card of the lists, by name, with how often and how many copies it is played. */
export function cardBreakdown(lists: readonly StudyList[]): CardRow[] {
  const by = new Map<string, { section: DeckSection; counts: Map<number, number> }>()
  const prints = new Map<string, Map<string, Map<number, number>>>()
  for (const l of lists) {
    const per = new Map<string, { n: number; section: DeckSection }>()
    for (const [n, name, set, number, section] of l.cards) {
      per.set(name, { n: (per.get(name)?.n ?? 0) + n, section })
      const p = prints.get(name) ?? new Map<string, Map<number, number>>()
      const k = `${set} ${number}`
      const c = p.get(k) ?? new Map<number, number>()
      c.set(n, (c.get(n) ?? 0) + 1)
      p.set(k, c)
      prints.set(name, p)
    }
    for (const [name, { n, section }] of per) {
      const row = by.get(name) ?? { section, counts: new Map() }
      row.counts.set(n, (row.counts.get(n) ?? 0) + 1)
      by.set(name, row)
    }
  }
  const total = lists.length || 1
  return [...by]
    .map(([name, { section, counts }]) => {
      const n = [...counts.values()].reduce((a, b) => a + b, 0)
      const [mode, modeN] = [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]
      const ps = [...(prints.get(name) ?? [])]
        .map(([k, c]) => {
          const [set, number] = k.split(' ')
          const used = [...c.values()].reduce((a, b) => a + b, 0)
          return { set, number, lists: used, share: used / n, mode: [...c].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0] }
        })
        .sort((a, b) => b.lists - a.lists)
      return { name, section, lists: n, share: n / total, avg: [...counts].reduce((a, [c, k]) => a + c * k, 0) / n, mode, modeShare: modeN / n, counts: Object.fromEntries(counts), prints: ps }
    })
    .sort((a, b) => b.share - a.share || b.avg - a.avg || a.name.localeCompare(b.name))
}

export const CORE = 0.75
export const TECH = 0.15

// -------------------------------------------------------------------- techs
export interface TechImpact {
  with: Tally
  without: Tally
  /** Rival where the lists with the card do best compared with those without (min. games each side). */
  best: { deck: string; with: Tally; without: Tally } | null
}

/** Results of the lists that play a card against those that do not. */
export function techImpact(lists: readonly StudyList[], name: string, min = 8): TechImpact {
  const yes = lists.filter((l) => l.cards.some((c) => c[1] === name))
  const no = lists.filter((l) => !l.cards.some((c) => c[1] === name))
  const a = matchups(yes)
  const b = new Map(matchups(no).map((m) => [m.deck, m]))
  let best: TechImpact['best'] = null
  let gap = 0
  for (const m of a) {
    const o = b.get(m.deck)
    if (!o || games(m) < min || games(o) < min) continue
    const d = winRate(m)! - winRate(o)!
    if (d > gap) {
      gap = d
      best = { deck: m.deck, with: m, without: o }
    }
  }
  return { with: overall(yes), without: overall(no), best }
}

// ----------------------------------------------------------------- matchups
export interface MatchupRow extends Tally {
  deck: string
}

/** Rounds against each rival archetype, most played first. Unknown rivals and byes are left out. */
export function matchups(lists: readonly StudyList[]): MatchupRow[] {
  const by = new Map<string, MatchupRow>()
  for (const l of lists)
    for (const r of played(l)) {
      if (!r.deck) continue
      const row = by.get(r.deck) ?? { deck: r.deck, w: 0, l: 0, t: 0 }
      add(row, r.res)
      by.set(r.deck, row)
    }
  return [...by.values()].sort((a, b) => games(b) - games(a) || (winRate(b) ?? 0) - (winRate(a) ?? 0))
}

// -------------------------------------------------------------------- lists
/** Best results first: top cut, then Day 2, then placement within the field and record. */
export function ranked(lists: readonly StudyList[], events: readonly StudyEvent[]): StudyList[] {
  const size = new Map(events.map((e) => [e.id, e.players]))
  const stage = (l: StudyList) => (l.stage === 'top' ? 2 : l.stage === 'day2' ? 1 : 0)
  // Big in-person events weigh more than online ones of the same stage.
  const rel = (l: StudyList) => (l.place ? l.place / (size.get(l.ev) ?? l.place) : 1)
  return [...lists].sort((a, b) => stage(b) - stage(a) || rel(a) - rel(b) || (winRate(b) ?? 0) - (winRate(a) ?? 0))
}

const SECTIONS: [DeckSection, string][] = [
  ['pokemon', 'Pokémon'],
  ['trainer', 'Trainer'],
  ['energy', 'Energy'],
]
/** The list in the PTCGL import format. */
export function toPtcgl(cards: readonly StudyCard[]): string {
  return SECTIONS.filter(([sec]) => cards.some((c) => c[4] === sec)).map(([sec, label]) => {
    const rows = cards.filter((c) => c[4] === sec)
    return `${label}: ${rows.reduce((a, c) => a + c[0], 0)}\n${rows.map(([n, name, set, num]) => `${n} ${name} ${set} ${num}`.trim()).join('\n')}`
  }).join('\n\n')
}

export const record = (x: Tally) => `${x.w}-${x.l}-${x.t}`

/** Rounds to a whole number with x.5 going down: 2.5 → 2, 2.6 → 3. */
export const roundHalfDown = (x: number) => Math.ceil(x - 0.5)

// ------------------------------------------------------------------- builds
export interface Build {
  /** The real list closest to every other list of its group. */
  medoid: StudyList
  /**
   * The list to show: the most typical one among those with the best results of the group
   * (Day 2 / top cut, else the best records with 5+ rounds), else the medoid.
   */
  rep: StudyList
  lists: StudyList[]
  share: number
  /** Cards that set the group apart: played much more (+) or much less (−) than in the rest. */
  marks: { name: string; diff: number }[]
}

/** Copies of each card name of a list. */
const countsOf = (l: StudyList) => {
  const m = new Map<string, number>()
  for (const [n, name] of l.cards) m.set(name, (m.get(name) ?? 0) + n)
  return m
}
/** Cards that differ between two lists (60 = nothing in common, 0 = identical by name). */
function distance(a: Map<string, number>, b: Map<string, number>): number {
  let d = 0
  for (const [k, v] of a) d += Math.abs(v - (b.get(k) ?? 0))
  for (const [k, v] of b) if (!a.has(k)) d += v
  return d / 2
}

/**
 * The `k` main ways the archetype is built: lists grouped by k-medoids on their card counts.
 * Each group is represented by a real list (its medoid), never by a made-up one.
 */
export function builds(lists: readonly StudyList[], k = 3): Build[] {
  const n = lists.length
  if (!n) return []
  const v = lists.map(countsOf)
  const D = Array.from({ length: n }, () => new Float32Array(n))
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const d = distance(v[i], v[j])
      D[i][j] = d
      D[j][i] = d
    }
  const sum = (i: number, members: number[]) => members.reduce((a, j) => a + D[i][j], 0)
  const all = [...Array(n).keys()]
  // PAM BUILD: the most central list, then each time the list that lowers the total distance the most.
  const med = [all.reduce((b, i) => (sum(i, all) < sum(b, all) ? i : b), 0)]
  const near = Float32Array.from(all, (i) => D[i][med[0]])
  while (med.length < Math.min(k, n)) {
    let best = -1
    let gain = 0
    for (const c of all) {
      if (med.includes(c)) continue
      let g = 0
      for (const i of all) g += Math.max(0, near[i] - D[i][c])
      if (g > gain) {
        gain = g
        best = c
      }
    }
    if (best < 0) break
    med.push(best)
    for (const i of all) near[i] = Math.min(near[i], D[i][best])
  }
  let groups: number[][] = []
  for (let it = 0; it < 20; it++) {
    groups = med.map(() => [])
    for (const i of all) groups[med.reduce((b, m, g) => (D[i][m] < D[i][med[b]] ? g : b), 0)].push(i)
    let moved = false
    groups.forEach((g, gi) => {
      if (!g.length) return
      const best = g.reduce((b, i) => (sum(i, g) < sum(b, g) ? i : b), g[0])
      if (best !== med[gi]) {
        med[gi] = best
        moved = true
      }
    })
    if (!moved) break
  }
  const avg = (ids: number[], name: string) => ids.reduce((a, i) => a + (v[i].get(name) ?? 0), 0) / (ids.length || 1)
  const names = [...new Set(v.flatMap((m) => [...m.keys()]))]
  return groups
    .map((g, gi) => {
      const rest = all.filter((i) => !g.includes(i))
      const marks = names
        .map((name) => ({ name, diff: avg(g, name) - avg(rest, name) }))
        .filter((m) => Math.abs(m.diff) >= 0.75)
        .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
        .slice(0, 4)
      const good = g.filter((i) => lists[i].stage)
      const rounds = (i: number) => lists[i].rounds.filter((r) => !r.bye).length
      const pool = good.length
        ? good
        : g
            .filter((i) => rounds(i) >= 5)
            .sort((a, b) => (winRate(overall([lists[b]])) ?? 0) - (winRate(overall([lists[a]])) ?? 0))
            .slice(0, Math.max(1, Math.ceil(g.length / 4)))
      const rep = pool.length ? pool.reduce((b, i) => (sum(i, g) < sum(b, g) ? i : b), pool[0]) : med[gi]
      return { medoid: lists[med[gi]], rep: lists[rep], lists: g.map((i) => lists[i]), share: g.length / n, marks }
    })
    .filter((b) => b.lists.length)
    .sort((a, b) => b.lists.length - a.lists.length)
}
