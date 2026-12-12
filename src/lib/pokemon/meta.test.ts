import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aggregate, day2, outcome, reachChance, tierOf, type MetaFile, recencyWeights, structureOf } from './meta.ts'

const file: MetaFile = {
  source: 't', updated: '2026-12-12', formats: { DRI: 'Delta Reign' }, current: 'DRI',
  events: [{ id: 'e1', name: 'R', date: '', end: '2026-12-06', format: 'DRI', players: 100, day2: 20, rounds: 8, cut: 16 }, { id: 'e0', name: 'Old', date: '', end: '2026-10-04', format: '30C', players: 10, day2: 2, rounds: 8, cut: 16 }],
  decks: [
    { id: 'a', name: 'A', icons: ['a'], ev: { e1: [60, 15, 300, 250, 50], e0: [10, 2, 1, 1, 1] } },
    { id: 'b', name: 'B', icons: ['b'], ev: { e1: [40, 5, 200, 250, 50] } },
  ],
  mu: { DRI: { 'a|b': [60, 10, 30], 'b|a': [30, 10, 60], 'a|a': [40, 20, 40] }, ALL: {} },
}

test('aggregate: shares add up to 100, conversion and win % like Labs', () => {
  const m = aggregate(file, 'DRI')
  assert.equal(m.players, 100)
  assert.deepEqual(m.decks.map((d) => d.id), ['a', 'b'])
  assert.equal(m.decks[0].d1 + m.decks[1].d1, 100)
  assert.equal(m.decks[0].d2, 75)
  assert.equal(m.decks[0].conv, 25)
  assert.ok(Math.abs(m.decks[0].win - ((300 + 50 / 3) / 600) * 100) < 1e-9)
  assert.equal(aggregate(file, 'ALL').players, 110)
})

test('tiers', () => {
  assert.equal(tierOf({ d1: 8, conv: 20, players: 500 }, 18), 'tier1')
  assert.equal(tierOf({ d1: 3, conv: 30, players: 200 }, 18), 'sleeper')
  assert.equal(tierOf({ d1: 3, conv: 15, players: 200 }, 18), 'tier2')
  assert.equal(tierOf({ d1: 0.4, conv: 10, players: 30 }, 18), 'rogue')
})

test('outcome: meta matchup, then my games move it with the prior weight', () => {
  const m = aggregate(file, 'DRI')
  const a = m.decks[0]
  const o = outcome(file, 'DRI', a, 'b')
  assert.ok(Math.abs(o.win - 0.6) < 1e-9 && Math.abs(o.tie - 0.1) < 1e-9)
  const mine = outcome(file, 'DRI', a, 'b', { w: 0, t: 0, l: 12 })
  assert.ok(Math.abs(mine.win - 0.3) < 1e-9)
})

test('reachChance: exact cases', () => {
  assert.equal(reachChance([{ win: 1, tie: 0 }, { win: 1, tie: 0 }], 6), 1)
  assert.ok(Math.abs(reachChance([{ win: 0.5, tie: 0 }, { win: 0.5, tie: 0 }], 6) - 0.25) < 1e-12)
  // 8 rounds, 16 points, coin flips without ties: P(at least 6 wins) = 37/256
  assert.ok(Math.abs(reachChance(Array(8).fill({ win: 0.5, tie: 0 }), 16) - 37 / 256) < 1e-12)
})

test('day2: a favourable matchup has positive impact and rivals go best to worst', () => {
  const m = aggregate(file, 'DRI')
  const r = day2(file, m, m.decks[0], new Map())
  assert.ok(r.chance > 0 && r.chance < 1)
  const b = r.rivals.find((x) => x.deck.id === 'b')!
  assert.ok(b.impact > 0)
  assert.equal(r.rivals[0].deck.id, 'b')
})

test('recency weighting and the real Day 1 structure', () => {
  const w = recencyWeights([
    { id: 'new', end: '2026-12-06' },
    { id: 'old', end: '2026-11-15' },
  ] as MetaFile['events'])
  assert.equal(w.get('new'), 1)
  assert.ok(Math.abs(w.get('old')! - 0.5) < 1e-9)
  const s = structureOf(file)
  assert.deepEqual([s.rounds, s.need, s.agree], [8, 16, 2])
  const all = aggregate(file, 'ALL')
  const a = all.decks.find((d) => d.id === 'a')!
  // e0 is 63 days older: three half-lives, it weighs 1/8.
  assert.ok(Math.abs(a.p1 - ((60 + 10 / 8) / (100 + 10 / 8)) * 100) < 1e-9)
})
