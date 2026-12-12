import { test } from 'node:test'
import assert from 'node:assert/strict'
import { basicOpening, choose, prizedAll, prizedAny, seenByKept } from './consistency.ts'

const near = (a: number, b: number, eps = 0.002) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`)

test('hypergeometric consistency', () => {
  assert.equal(choose(60, 7), 386206920)
  near(basicOpening(10), 1 - choose(50, 7) / choose(60, 7)) // ≈ 74 %: a mulligan every 4 games
  near(basicOpening(15), 1 - choose(45, 7) / choose(60, 7))
  near(prizedAny(1), 0.1)
  near(prizedAny(4), 1 - choose(56, 6) / choose(60, 6))
  near(prizedAll(2), choose(58, 4) / choose(60, 6))
  // 4 copies of a Trainer seen in a kept hand + first draw: a bit above the unconditional 8-card value.
  const raw8 = 1 - choose(56, 8) / choose(60, 8)
  const kept = seenByKept(4, 12)
  assert.ok(kept > raw8 - 0.02 && kept < raw8 + 0.05, `${kept} vs ${raw8}`)
  // A Basic that is every Basic of the deck is always in a kept hand.
  near(seenByKept(4, 4, false, true), 1)
})
