import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reachChance } from './meta.ts'
import { monteCarlo, projectField, volatility } from './montecarlo.ts'

test('Monte Carlo agrees with the exact distribution and projections add up to 100', () => {
  const outcomes = new Map([
    ['a', { win: 0.6, tie: 0.1, loss: 0.3, games: 100, mine: 0 }],
    ['b', { win: 0.4, tie: 0.1, loss: 0.5, games: 100, mine: 0 }],
  ])
  const field = new Map([['a', 50], ['b', 50]])
  const r = monteCarlo({ fields: Array(8).fill(field), outcomes, need: 16, comfy: 19, sims: 20000 })
  const exact = reachChance(Array(8).fill({ win: 0.5, tie: 0.1 }), 16)
  assert.ok(Math.abs(r.day2 - exact) < 0.015, `${r.day2} vs ${exact}`)
  assert.ok(r.comfy < r.day2)
  assert.ok(Math.abs(r.points.reduce((a, b) => a + b, 0) - 1) < 1e-9)
  assert.equal(monteCarlo({ fields: Array(8).fill(field), outcomes, need: 16, comfy: 19, sims: 500 }).day2, monteCarlo({ fields: Array(8).fill(field), outcomes, need: 16, comfy: 19, sims: 500 }).day2)
  const v = volatility(outcomes, field)
  assert.ok(Math.abs(v - 10) < 0.01, String(v))
  const p = projectField(new Map([['a', 20], ['b', 30], ['c', 50]]), new Map([['a', 40]]))
  assert.ok(Math.abs([...p.values()].reduce((x, y) => x + y, 0) - 100) < 1e-9)
  assert.equal(p.get('a'), 40)
  assert.ok(Math.abs(p.get('b')! - 22.5) < 1e-9)
})
