import prevo from '../../data/pokemon/prevo.json'
import { basicOpening } from '../../lib/pokemon/consistency'
import { parseDeck, type DeckCard } from '../../lib/pokemon/deck'
import { diffLists } from '../../lib/pokemon/season'
import { META } from '../pokemon/data'

const PREVO = prevo as Record<string, string>
export const parseList = (t: string) => parseDeck(t, META.aceSpecs)
const speciesKey = (name: string) =>
  name
    .replace(/^[\w.]+'s\s+/, '')
    .replace(/\s+(ex|V|VSTAR|VMAX)$/i, '')
    .replace(/^Mega\s+/i, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
/** A Pokémon card is taken as Basic when its species does not evolve from another one. */
export const isBasicCard = (c: DeckCard) => c.section === 'pokemon' && !PREVO[speciesKey(c.name)]
/** Chance of a hand with a Basic Pokémon (no mulligan) for a list. */
export function openingOf(listText: string): { basics: number; chance: number } {
  const basics = parseList(listText).cards.filter(isBasicCard).reduce((a, c) => a + c.count, 0)
  return { basics, chance: basicOpening(basics) }
}
/** Card changes from list a to list b. */
export const listDiff = (a: string, b: string) => diffLists(parseList(a).cards, parseList(b).cards)
