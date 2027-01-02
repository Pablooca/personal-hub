import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseMatch, readRival } from './matchText.ts'
import { LOSS_REASONS, RIVAL_CONCEDES } from './quickLog.ts'

const DECKS = (JSON.parse(readFileSync(new URL('../../data/pokemon/birmingham-meta.json', import.meta.url), 'utf8')) as { decks: { id: string; name: string }[] }).decks

test('score in games or in words', () => {
  const of = (s: string) => parseMatch(s) && [parseMatch(s)!.score, parseMatch(s)!.format, parseMatch(s)!.text]
  assert.deepEqual(of('1-2 dragapult mano muerta'), ['1-2', 'bo3', 'dragapult mano muerta'])
  assert.deepEqual(of('2 - 0 contra Gholdengo'), ['2-0', 'bo3', 'Gholdengo'])
  assert.deepEqual(of('1-0 crustle'), ['W', 'bo1', 'crustle'])
  assert.deepEqual(of('Derrota vs. crustle'), ['L', 'bo1', 'crustle'])
  assert.deepEqual(of('empate'), ['T', 'bo1', ''])
  for (const bad of ['', 'dragapult', '3-1 dragapult', '2-2', '1-25 dragapult', 'toString crustle', 'constructor']) assert.equal(parseMatch(bad), null, bad)
})

test('who went first and yesterday, without taking words of the note', () => {
  const m = parseMatch('2-1 ayer dragapult voy segundo')!
  assert.deepEqual([m.yesterday, m.first, m.text], [true, false, 'dragapult'])
  assert.equal(parseMatch('W dragapult empecé primero')!.first, true)
  const n = parseMatch('1-2 dragapult perdí el primero por prisas')!
  assert.deepEqual([n.first, n.text], [null, 'dragapult perdí el primero por prisas'])
})

test('rival, reasons and note', () => {
  const of = (s: string) => {
    const r = readRival(s, DECKS)
    return [r.decks.map((d) => d.name), r.reasons, r.lesson]
  }
  assert.deepEqual(of('dragapult mano muerta'), [['Dragapult'], ['brick'], ''])
  assert.deepEqual(of('Dragapult Dusknoir misplay, guardar Iono para el final'), [['Dragapult Dusknoir'], ['misplay'], 'guardar Iono para el final'])
  assert.deepEqual(of('dragapult ex mal matchup y mala suerte'), [['Dragapult'], ['matchup', 'rng'], ''])
  assert.deepEqual(of('garchomp'), [["Cynthia's Garchomp"], [], ''])
  assert.deepEqual(of('marnies grimmsnarl')[0], ["Marnie's Grimmsnarl"])
  assert.deepEqual(of('crustle el rival concede'), [['Crustle'], ['opp_concede'], ''])
  assert.deepEqual(of(''), [[], [], ''])
  // Not a deck: nothing is invented and the text stays whole.
  assert.deepEqual(of('un mazo raro'), [[], [], 'un mazo raro'])
  assert.ok((of('lucario')[0] as string[]).length > 1, 'several decks: the caller has to choose')
})

test('every reason exists in the app', () => {
  const known = new Set<string>([...LOSS_REASONS.map(([k]) => k), RIVAL_CONCEDES])
  const said = ['rival concede', 'concedo', 'no conocía el mazo', 'mal matchup', 'brick', 'rng', 'sin tiempo', 'mala tech', 'fallo mío']
  const got = said.map((s) => readRival(s, []).reasons)
  assert.ok(got.every((r) => r.length === 1 && known.has(r[0])), JSON.stringify(got))
  assert.equal(new Set(got.flat()).size, 9)
})
