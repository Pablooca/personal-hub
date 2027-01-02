import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import type { MetaFile } from './meta.ts'
import { myChance, myFinalPoints, simulateSwiss, type SimConfig } from './simulate.ts'
import { bo3TieRate, tieText } from './tieRate.ts'

const event = (id: string, format: string) => ({ id, name: id, date: '', end: '2026-12-06', format, players: 4, day2: 1, rounds: 8, cut: 16 })
const file = {
  updated: '2026-12-12', current: 'DRI', events: [event('now', 'DRI'), event('old', '30C')],
  decks: [
    { id: 'a', name: 'A', icons: [], ev: { now: [2, 1, 6, 2, 2], old: [2, 1, 0, 0, 100] } },
    { id: 'b', name: 'B', icons: [], ev: { now: [2, 1, 2, 6, 2] } },
  ],
} as unknown as MetaFile

test('tie rate: each match counted once and only the current format', () => {
  const t = bo3TieRate(file, 10)!
  assert.deepEqual([t.matches, t.ties, t.rate, t.events, t.scope], [10, 2, 0.2, 1, 'format'])
})

test('a format with few matches falls back to the season, and too little data to nothing', () => {
  const t = bo3TieRate(file, 11)!
  assert.deepEqual([t.scope, t.events, t.matches, t.ties], ['season', 2, 60, 52])
  assert.equal(bo3TieRate(file), null)
})

test('the real file gives about 14.5 %, and the calculator stays sane with it', () => {
  const real = JSON.parse(readFileSync(new URL('../../data/pokemon/birmingham-meta.json', import.meta.url), 'utf8')) as MetaFile
  const t = bo3TieRate(real)!
  assert.ok(t.rate > 0.05 && t.rate < 0.3, String(t.rate))
  if (real.updated === '2026-12-12') {
    assert.equal(t.rate, 9679 / 66707)
    assert.match(tieText(t), /^14,5 % de empates: 4\.840 de 33\.354 partidas BO3 en 3 torneos oficiales del formato actual/)
  }
  const base: SimConfig = { players: 64, rounds: 6, tieRate: t.rate, drops: [], dropRate: 0, phase: null, topCut: 8, topCutType: 'standard', cap: 16, sims: 300, seed: 7 }
  const sim = simulateSwiss(base)
  const players = sim.lines.reduce((a, l) => a + l.players, 0)
  assert.ok(Math.abs(players - 64) < 0.01, String(players))
  const byPoints = [...sim.byPoints].sort((a, b) => a[0] - b[0]).map(([, v]) => v)
  byPoints.forEach((v, i) => assert.ok(v >= 0 && v <= 1 && (i === 0 || v >= byPoints[i - 1] - 1e-9)))
  // A player like the rest gets in about 8 times in 64.
  const chance = myChance(myFinalPoints({ wins: 0, losses: 0, ties: 0 }, 6, 0.5, t.rate), sim)
  assert.ok(Math.abs(chance - 8 / 64) < 0.02, String(chance))
})
