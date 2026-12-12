import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { aggregate, fieldAt, outcome, structureOf, type MetaDeck, type Structure, type MetaFile, type MetaScope, type Outcome, type Scope } from '../../lib/pokemon/meta'
import { monteCarlo, projectField, volatility, type McResult } from '../../lib/pokemon/montecarlo'
import { matchesOf, type Match } from '../../lib/pokemon/stats'
import { rate3, trainStats, trueWinrate, type TrainStats } from '../../lib/pokemon/training'
import type { TcgDeck } from '../../lib/types'
import { familyOf } from '../../lib/pokemon/family'
import { useData } from '../../state/data'
import { trainGames, trainingStart } from './shared'

const read = <T,>(k: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(k)
    return v === null ? fallback : (JSON.parse(v) as T)
  } catch {
    return fallback
  }
}
const write = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* private mode */
  }
}


export interface Evaluation {
  deck: TcgDeck
  archetype: MetaDeck | null
  stats: TrainStats
  outcomes: Map<string, Outcome>
  mc: McResult
  /** Win % weighted by the Day 1 share (ties a third), with my games blended in. */
  trueWr: number
  /** Plain win % of my games. */
  rawWr: number | null
  volatility: number
}

interface Ctx {
  file: MetaFile
  /** Real Day 1 structure of this season's events (rounds and Day 2 cut). */
  real: Structure
  /** First day counted as Birmingham training. */
  from: string
  meta: MetaScope
  scope: Scope
  setScope: (s: Scope) => void
  rounds: number
  need: number
  setStructure: (rounds: number, need: number) => void
  /** Projected Day 1 share of some archetypes for Birmingham (%). */
  pinned: Map<string, number>
  setPinned: (p: Map<string, number>) => void
  /** Field expected in each round (with the projection applied). */
  fields: Map<string, number>[]
  /** Day 1 shares of the expected field. */
  shares: Map<string, number>
  ms: Match[]
  deckId: string
  setDeckId: (id: string) => void
  /** Scope of my games for the active deck: only this version or the whole family. */
  family: boolean
  setFamily: (v: boolean) => void
  evaluate: (deck: TcgDeck, family?: boolean) => Evaluation
}
const BirminghamCtx = createContext<Ctx | null>(null)
export const useBirmingham = () => {
  const c = useContext(BirminghamCtx)
  if (!c) throw new Error('useBirmingham outside its provider')
  return c
}

export function BirminghamProvider({ file, children }: { file: MetaFile; children: ReactNode }) {
  const { data, source } = useData()
  const real = useMemo(() => structureOf(file), [file])
  const from = trainingStart(source !== 'supabase')
  const [scope, setScopeS] = useState<Scope>(() => (read<string>('ph-bham-scope', 'DRI') === 'ALL' ? 'ALL' : 'DRI'))
  const [structure, setStructureS] = useState<{ rounds: number; need: number }>(() => read('ph-bham-structure-v2', { rounds: real.rounds, need: real.need }))
  const [pinnedObj, setPinnedObj] = useState<Record<string, number>>(() => read('ph-bham-pinned', {}))
  const [deckPref, setDeckPref] = useState<string>(() => read('ph-bham-deck', ''))
  const [family, setFamilyS] = useState<boolean>(() => read('ph-bham-family', false))
  const meta = useMemo(() => aggregate(file, scope), [file, scope])
  const pinned = useMemo(() => new Map(Object.entries(pinnedObj).filter(([id]) => meta.decks.some((d) => d.id === id))), [pinnedObj, meta])
  const fields = useMemo(() => Array.from({ length: structure.rounds }, (_, i) => (pinned.size ? projectField(fieldAt(meta, i, structure.rounds), pinned) : fieldAt(meta, i, structure.rounds))), [meta, structure.rounds, pinned])
  const shares = useMemo(() => (pinned.size ? projectField(new Map(meta.decks.map((d) => [d.id, d.p1])), pinned) : new Map(meta.decks.map((d) => [d.id, d.p1]))), [meta, pinned])
  const ms = useMemo(() => matchesOf(data.tournaments, data.tournament_rounds, data.pokemon_matches), [data.tournaments, data.tournament_rounds, data.pokemon_matches])

  const pool = data.tcg_decks.filter((d) => d.testing === 'active')
  const deckId = data.tcg_decks.some((d) => d.id === deckPref) ? deckPref : (pool[0] ?? data.tcg_decks.at(-1))?.id ?? ''

  const cache = useMemo(() => new Map<string, Evaluation>(), [file, meta, fields, shares, ms, structure.need, data.tcg_decks, from])
  const evaluate = (deck: TcgDeck, fam = family): Evaluation => {
    const key = `${deck.id}|${fam}`
    const hit = cache.get(key)
    if (hit) return hit
    const ids = new Set(fam ? familyOf(data.tcg_decks, deck.id).map((d) => d.id) : [deck.id])
    const stats = trainStats(trainGames(file, ms, ids, from))
    const archetype = meta.decks.find((d) => d.id === deck.archetype) ?? null
    const outcomes = new Map(meta.decks.map((r) => [r.id, outcome(file, meta.scope, archetype, r.id, stats.weighted.get(r.id) ?? null)]))
    const mc = monteCarlo({ fields, outcomes, need: structure.need, comfy: structure.need + 3 })
    const ev: Evaluation = {
      deck, archetype, stats, outcomes, mc,
      trueWr: trueWinrate(shares, (id) => { const o = outcomes.get(id)!; return o.win + o.tie / 3 }),
      rawWr: rate3(stats.all),
      volatility: volatility(outcomes, shares),
    }
    cache.set(key, ev)
    return ev
  }

  const value: Ctx = {
    file, real, from, meta, scope, rounds: structure.rounds, need: structure.need, pinned, fields, shares, ms, deckId, family, evaluate,
    setScope: (s) => (setScopeS(s), write('ph-bham-scope', s)),
    setStructure: (rounds, need) => (setStructureS({ rounds, need }), write('ph-bham-structure-v2', { rounds, need })),
    setPinned: (p) => {
      const o = Object.fromEntries(p)
      setPinnedObj(o)
      write('ph-bham-pinned', o)
    },
    setDeckId: (id) => (setDeckPref(id), write('ph-bham-deck', id)),
    setFamily: (v) => (setFamilyS(v), write('ph-bham-family', v)),
  }
  return <BirminghamCtx.Provider value={value}>{children}</BirminghamCtx.Provider>
}
