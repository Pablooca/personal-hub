/** Who a rival deck was, for every Road to Birmingham statistic. Pure. */
import type { MetaFile } from './meta'
import { rivalKey } from './stats.ts'
import type { PokemonMatch } from '../types'

export type RivalRow = Pick<PokemonMatch, 'opponent_archetype' | 'opponent_icons' | 'opponent_deck_name'>
type NamedRow = Pick<RivalRow, 'opponent_archetype' | 'opponent_deck_name'>
interface AppDeck {
  id: string
  name: string
  icons: string[]
}
type AppDecks = ReadonlyMap<string, AppDeck>

export const foldName = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim()

/** Names of the catch-all tile of the long form: the same thing as Labs' own «Other». */
const CATCH_ALL = new Set(['otros', 'other'])

const names = new WeakMap<MetaFile, Map<string, string>>()
/** Folded deck name → Labs id, built once per file (this runs for every game on every render). */
function namesOf(meta: MetaFile) {
  let m = names.get(meta)
  if (!m) names.set(meta, (m = new Map(meta.decks.map((d) => [foldName(d.name), d.id]))))
  return m
}

/**
 * Labs archetype of an opponent, from the app archetype (by name) or the custom deck name; null if it is none.
 * Custom decks are stored with the archetype 'other', and Labs also has a deck with that id: it is never
 * matched by id, or every deck typed by hand would end up as «Other».
 */
export function labsIdOf(meta: MetaFile, r: NamedRow, app: AppDecks): string | null {
  const id = r.opponent_archetype
  const byName = (name: string) => namesOf(meta).get(foldName(name)) ?? null
  if (id && id !== 'other') {
    if (meta.decks.some((d) => d.id === id)) return id
    const a = app.get(id)
    if (a) return byName(a.name)
  }
  const name = foldName(r.opponent_deck_name)
  if (!name) return null
  return CATCH_ALL.has(name) ? (meta.decks.find((d) => d.id === 'other')?.id ?? null) : byName(name)
}

/** One identity per deck: Labs archetype when known, else the app archetype, else the custom deck by its name (or its icons). */
export function rivalOf(meta: MetaFile, r: RivalRow, app: AppDecks, iconName: (slug: string) => string = (s) => s): { rival: string; rivalName: string; rivalIcons: string[] } {
  const labs = labsIdOf(meta, r, app)
  const deck = labs ? meta.decks.find((d) => d.id === labs) : undefined
  if (deck) return { rival: deck.id, rivalName: deck.name, rivalIcons: deck.icons }
  const known = r.opponent_archetype ? app.get(r.opponent_archetype) : undefined
  if (known) return { rival: `app:${known.id}`, rivalName: known.name, rivalIcons: known.icons }
  const name = r.opponent_deck_name.trim()
  if (name) return { rival: `custom:${foldName(name)}`, rivalName: name, rivalIcons: r.opponent_icons }
  if (r.opponent_archetype && r.opponent_icons.length) return { rival: `custom:${rivalKey(r)}`, rivalName: r.opponent_icons.map(iconName).join(' '), rivalIcons: r.opponent_icons }
  return { rival: '', rivalName: '', rivalIcons: [] }
}
