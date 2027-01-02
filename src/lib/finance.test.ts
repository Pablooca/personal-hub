import { test } from 'node:test'
import assert from 'node:assert/strict'
import { accountBalances, byCategory, summarise } from './finance.ts'
import type { Account, Transaction } from './types.ts'

let n = 0
const T = (amount: number, type: Transaction['type'], o: Partial<Transaction> = {}): Transaction => ({ id: `t${++n}`, date: '2026-12-01', amount, concept: '', type, category: 'other', account: 'Nómina', created_at: '', ...o })
const A = (name: string, is_primary: boolean): Account => ({ id: name, name, kind: is_primary ? 'checking' : 'savings', color: 'sky', is_primary, created_at: '' })

test('totals and balances come to the cent: 0.3 - 0.1 - 0.2 is 0, not -0.00', () => {
  const txs = [T(0.3, 'income'), T(0.1, 'expense'), T(0.2, 'expense')]
  const s = summarise(txs)
  assert.equal(s.expense, 0.3)
  assert.ok(Object.is(s.net, 0))
  assert.ok(Object.is(s.savingsRate, 0))
  assert.ok(Object.is(accountBalances(txs, [A('Nómina', true)])[0].balance, 0))
  assert.deepEqual(byCategory(txs, 'expense'), [{ category: 'other', total: 0.3 }])
})

test('balances with savings: out of the primary account, into the other, to the cent', () => {
  const b = accountBalances([T(0.3, 'income'), T(0.1, 'investment', { account: 'Hucha' }), T(0.2, 'investment', { account: 'Hucha' })], [A('Nómina', true), A('Hucha', false)])
  assert.deepEqual(b.map((x) => [x.name, x.balance, x.count]), [['Nómina', 0, 1], ['Hucha', 0.3, 2]])
  assert.ok(Object.is(b[0].balance, 0))
})
