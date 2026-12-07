import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advancing, cleanPhases, phaseOf, ruleText, standing, swissFormatOf, swissPhases } from './phases.ts'
import type { SwissPhase } from '../types.ts'

// 8 rounds BO1 → 16+ points or top 8 → 3 rounds BO1 → 24+ points (max 8) or top 8 → top cut BO3.
const phases: SwissPhase[] = [
  { rounds: 8, format: 'bo1', advance: { points: 16, top: 8, max: null } },
  { rounds: 3, format: 'bo1', advance: { points: 24, top: 8, max: 8 } },
]
const t = { swiss_phases: phases, swiss_rounds: 11, swiss_format: 'bo1' as const }

test('rounds are numbered continuously across phases', () => {
  assert.deepEqual(swissPhases(t).map((p) => [p.from, p.to]), [[1, 8], [9, 11]])
  assert.deepEqual([1, 8, 9, 11, 12].map((n) => phaseOf(t, n).index), [0, 0, 1, 1, 1])
  assert.equal(swissFormatOf({ ...t, swiss_phases: [phases[0], { ...phases[1], format: 'bo3' }] }, 9), 'bo3')
})

test('a plain tournament is one phase', () => {
  const plain = { swiss_phases: [], swiss_rounds: 6, swiss_format: 'bo3' as const }
  assert.deepEqual(swissPhases(plain), [{ index: 0, rounds: 6, format: 'bo3', advance: null, from: 1, to: 6 }])
  assert.equal(phaseOf({ ...plain, swiss_rounds: null }, 9).index, 0)
})

test('whichever is higher: points or top N, points capped by max', () => {
  const rule1 = phases[0].advance!
  assert.equal(advancing(rule1, [21, 18, 16, 16, 15, 15, 12, 12, 9, 9, 3]), 8) // only 4 with 16+ → top 8
  assert.equal(advancing(rule1, [...Array(20).fill(16), 3, 0]), 20) // 20 with 16+ → all of them
  assert.equal(advancing(phases[1].advance!, Array(12).fill(24)), 8) // capped at 8
  assert.equal(advancing(rule1, [16, 13]), 2)
})

test('my standing against a rule', () => {
  assert.equal(standing(phases[0].advance!, 16), 'in')
  assert.equal(standing(phases[0].advance!, 13), 'maybe')
  assert.equal(standing(phases[1].advance!, 24), 'maybe') // capped
  assert.equal(standing({ points: 19, top: null, max: null }, 18), 'out')
})

test('rule text and cleanup', () => {
  assert.equal(ruleText(phases[0].advance!), '16 puntos o más, o el top 8 si son más')
  assert.equal(ruleText(phases[1].advance!), '24 puntos o más (máx. 8), o el top 8 si son más')
  assert.equal(ruleText({ points: null, top: 8, max: null }), 'el top 8')
  assert.deepEqual(cleanPhases([{ rounds: 8.7, format: 'bo1', advance: { points: 0, top: null, max: 3 } }, { rounds: 0, format: 'bo3', advance: null }]), [{ rounds: 8, format: 'bo1', advance: null }])
})
