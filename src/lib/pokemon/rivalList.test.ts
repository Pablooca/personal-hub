import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseDeck } from './deck.ts'
import { cardKey, listPokemon, listProgress } from './rivalList.ts'
import type { Side } from './ptcgl.ts'

const LIST = `Pokémon: 3
2 Riolu MEG 76
1 Mega Lucario ex MEG 77

Trainer: 2
2 Ultra Ball SVI 196

Energy: 4
4 Basic {F} Energy SVE 6`

test('basic Energy keys match across list and log spellings', () => {
  assert.equal(cardKey('Basic {F} Energy'), cardKey('Basic Fighting Energy'))
  assert.equal(cardKey('Fighting Energy'), cardKey('Basic Fighting Energy'))
  assert.equal(cardKey('Boss’s Orders'), cardKey("Boss's Orders"))
})

test('list progress counts cards in play, under, attached and discarded', () => {
  const side: Side = {
    name: 'Rival',
    active: { name: 'Mega Lucario ex', damage: 0, energy: ['Basic Fighting Energy', 'Basic Fighting Energy'], tools: [], under: ['Riolu'] },
    bench: [],
    prizes: 6,
    hand: [],
    handSize: 5,
    discard: ['Ultra Ball', 'Ultra Ball', 'Ultra Ball'],
  }
  const rows = listProgress(parseDeck(LIST).cards, side)
  const by = Object.fromEntries(rows.map((r) => [r.card.name, [r.seen, r.left]]))
  assert.deepEqual(by['Riolu'], [1, 1])
  assert.deepEqual(by['Mega Lucario ex'], [1, 0])
  assert.deepEqual(by['Ultra Ball'], [2, 0]) // never more than the list says
  assert.deepEqual(Object.values(by).at(-1), [2, 2])
  assert.deepEqual(listPokemon(LIST), ['Riolu', 'Mega Lucario ex'])
})
