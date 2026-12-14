import { useEffect, useMemo, useState } from 'react'
import type { DeckCard } from '../../lib/pokemon/deck'
import { fetchByNumber, fetchCard, image, searchCards, type ApiCard } from '../pokemon/cards'

/** What the board needs of a card: its art, HP and type (for HP bars and frames). */
export interface CardArt {
  img: string | null
  big: string | null
  hp: number | null
  types: string[]
  category: 'pokemon' | 'trainer' | 'energy'
}

const KEY = 'ph-cardart-v1'
type Store = Record<string, { a: CardArt | null; d: string }>
let store: Store | null = null
const load = (): Store => {
  if (store) return store
  try {
    store = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Store
  } catch {
    store = {}
  }
  return store
}
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(load()))
  } catch {
    /* full: keep in memory */
  }
}

const artOf = (c: ApiCard): CardArt => {
  const k = c.category.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  return { img: image(c.image, 'low'), big: image(c.image, 'high'), hp: c.hp ?? null, types: c.types ?? [], category: k.startsWith('pok') ? 'pokemon' : k.startsWith('ener') ? 'energy' : 'trainer' }
}
const norm = (s: string) => s.replace(/[’‘]/g, "'").trim().toLowerCase()

/** Card for a name: the exact print of my list when it is there, else the newest print with that name. */
async function resolve(name: string, list: readonly DeckCard[]): Promise<CardArt | null> {
  const mine = list.find((c) => norm(c.name) === norm(name))
  if (mine?.set) {
    const c = await fetchByNumber('en', mine.set, mine.number)
    if (c) return artOf(c)
  }
  const hits = (await searchCards('en', name)).filter((h) => norm(h.name) === norm(name) && h.image)
  if (!hits.length) return null
  const c = await fetchCard('en', hits[0].id)
  return c ? artOf(c) : null
}

/**
 * Art for every card name of a game, fetched in the background (4 at a time) and cached in this browser.
 * Failures are retried the next day.
 */
export function useCardArt(names: readonly string[], list: readonly DeckCard[]): Map<string, CardArt> {
  const key = useMemo(() => [...new Set(names.map(norm))].sort().join('|'), [names])
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10)
    const todo = key.split('|').filter((n) => n && !(load()[n]?.a || load()[n]?.d === today))
    if (!todo.length) return
    let stop = false
    let i = 0
    void Promise.all(
      Array.from({ length: 4 }, async () => {
        while (i < todo.length && !stop) {
          const n = todo[i++]
          try {
            load()[n] = { a: await resolve(n, list), d: today }
          } catch {
            load()[n] = { a: null, d: today }
          }
          if (!stop) setVersion((v) => v + 1)
        }
      }),
    ).then(save)
    return () => {
      stop = true
      save()
    }
  }, [key, list])
  return useMemo(() => {
    void version
    const out = new Map<string, CardArt>()
    for (const n of key.split('|')) {
      const a = load()[n]?.a
      if (a) out.set(n, a)
    }
    return out
  }, [key, version])
}

/** Lookup helper that tolerates apostrophes and case. */
export const artFor = (arts: Map<string, CardArt>, name: string) => arts.get(norm(name)) ?? null

/** Energy type of an attached energy card, for its colour chip. */
export function energyType(name: string): string {
  const m = name.match(/\b(Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy|Dragon)\b/i)
  return m ? m[1][0].toUpperCase() + m[1].slice(1).toLowerCase() : 'Special'
}
