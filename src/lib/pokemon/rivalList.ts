/** A rival's published deck list read against a game: what has been seen and what is left to see. */
import { isBasicEnergy, parseDeck, type DeckCard, type DeckSection } from './deck.ts'
import type { Side } from './ptcgl.ts'

const SYMBOL: Record<string, string> = { g: 'grass', r: 'fire', w: 'water', l: 'lightning', p: 'psychic', f: 'fighting', d: 'darkness', m: 'metal', y: 'fairy' }
const TYPE = /\b(grass|fire|water|lightning|psychic|fighting|darkness|metal|fairy)\b/

/** Same key for "Basic {F} Energy", "Fighting Energy" and "Basic Fighting Energy"; else the folded name. */
export function cardKey(name: string): string {
  const f = name.replace(/[’‘]/g, "'").replace(/\{([a-z])\}/gi, (_, c: string) => SYMBOL[c.toLowerCase()] ?? c).trim().toLowerCase()
  if (isBasicEnergy(f)) {
    const t = f.match(TYPE)
    if (t) return `energy:${t[1]}`
  }
  return f
}

/** Cards of a side that are face up: in play (with what is under and attached) and in the discard. */
export function seenCards(side: Side): Map<string, number> {
  const out = new Map<string, number>()
  const add = (n: string) => out.set(cardKey(n), (out.get(cardKey(n)) ?? 0) + 1)
  for (const m of [side.active, ...side.bench]) if (m) [m.name, ...m.under, ...m.tools, ...m.energy].forEach(add)
  side.discard.forEach(add)
  return out
}

export interface ListRow {
  card: DeckCard
  seen: number
  /** Copies not seen yet (deck, hand or Prize cards). */
  left: number
}

/** Each card of the list with the copies seen so far. */
export function listProgress(cards: readonly DeckCard[], side: Side | null): ListRow[] {
  const seen = side ? seenCards(side) : new Map<string, number>()
  return cards.map((card) => {
    const k = cardKey(card.name)
    const s = Math.min(card.count, seen.get(k) ?? 0)
    // Copies already counted for an earlier line with the same name (two prints of one card).
    seen.set(k, (seen.get(k) ?? 0) - s)
    return { card, seen: s, left: card.count - s }
  })
}

/** Pokémon names of a list, for archetype detection. */
export function listPokemon(text: string): string[] {
  return parseDeck(text).cards.filter((c) => c.section === 'pokemon').map((c) => c.name)
}

export const SECTION_LABEL: Record<DeckSection, string> = { pokemon: 'Pokémon', trainer: 'Entrenadores', energy: 'Energías' }
