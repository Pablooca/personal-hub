import { test } from 'node:test'
import assert from 'node:assert/strict'
import { positiveAmount, readAmount, roundCents } from './amount.ts'

test('amounts: Spanish and English separators, signs, spaces and currency', () => {
  const cases: [string, number | null][] = [
    ['1.234', 1234], ['1,234', 1234], ['1.234,56', 1234.56], ['1,234.56', 1234.56], ['12,50', 12.5], ['12.5', 12.5], ['1.234.567', 1234567], ['1.234.567,89', 1234567.89],
    ['-3,20 €', -3.2], ['−3,20', -3.2], ['3,20-', -3.2], ['- 3,20', -3.2], ['+200', 200], ['€ 14.50', 14.5], ['14,50 EUR', 14.5], ['14eur', 14], ['20 euros', 20],
    ['1 234,56', 1234.56], ['1\u00a0234,56\u00a0€', 1234.56], ['1 234', 1234], ['12,', 12], [',5', 0.5], ['0,123', 0.12], ['0.005', 0.01], ['1234.567', 1234.57], ['1234,5', 1234.5], ['0', 0], ['1.234,5600', 1234.56],
    ['', null], [' ', null], ['abc', null], ['€', null], ['-', null], [',', null], ['1.2.3', null], ['1.23,45,6', null], ['12 50', null], ['1,2,3', null], ['12abc', null], ['--5', null], ['1.2345,5', null], ['1e5', null],
  ]
  for (const [raw, want] of cases) assert.equal(readAmount(raw), want, JSON.stringify(raw))
})

test('amounts in forms: no sign, no zero, a sane maximum', () => {
  assert.equal(positiveAmount('-3,20'), 3.2)
  assert.equal(positiveAmount('1.234'), 1234)
  assert.equal(positiveAmount('0'), null)
  assert.equal(positiveAmount('x'), null)
  assert.equal(positiveAmount('100.000.000'), null)
})

test('cents: no float leftovers and no negative zero', () => {
  assert.ok(Object.is(roundCents(0.3 - 0.1 - 0.2), 0))
  assert.equal(roundCents(0.1 + 0.2), 0.3)
})
