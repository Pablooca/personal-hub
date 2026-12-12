import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decklistRows, divisionFor } from './decklistPdf.ts'
import type { ParsedDeck } from './deck.ts'

test('decklistRows keeps Pokémon prints apart and merges Trainers by name', () => {
  const deck = {
    cards: [
      { count: 2, name: 'Dreepy', set: 'TWM', number: '128', section: 'pokemon' },
      { count: 1, name: 'Dreepy', set: 'PRE', number: '71', section: 'pokemon' },
      { count: 2, name: 'Ultra Ball', set: 'SVI', number: '196', section: 'trainer' },
      { count: 2, name: 'Ultra Ball', set: 'PAF', number: '91', section: 'trainer' },
      { count: 3, name: 'Basic Psychic Energy', set: 'SVE', number: '5', section: 'energy' },
    ],
    counts: { pokemon: 3, trainer: 4, energy: 3 }, total: 10, errors: [], warnings: [], valid: false,
  } as ParsedDeck
  const r = decklistRows(deck, (c) => (c.set === 'TWM' ? 'H' : 'G'))
  assert.equal(r.pokemon.length, 2)
  assert.equal(r.pokemon[0].reg, 'H')
  assert.deepEqual(r.trainer, [{ count: 4, name: 'Ultra Ball', set: '', number: '', reg: '' }])
  assert.equal(r.energy[0].count, 3)
})

test('divisionFor by birth year', () => {
  assert.equal(divisionFor('2003-05-01', 2027), 'master')
  assert.equal(divisionFor('2013-05-01', 2027), 'senior')
  assert.equal(divisionFor('2017-05-01', 2027), 'junior')
})
