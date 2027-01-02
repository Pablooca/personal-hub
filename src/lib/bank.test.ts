import { test } from 'node:test'
import assert from 'node:assert/strict'
import { markDuplicates, parseBankAmount, parseCsv, parseStatement } from './bank.ts'
import type { Transaction } from './types.ts'

const T = (id: string, o: Partial<Transaction>): Transaction => ({ id, date: '2026-12-01', amount: 200, concept: id, type: 'expense', category: 'other', account: 'Nómina', created_at: '', ...o })
const row = (amount: number, concept = '', date = '2026-12-01') => ({ date, concept, amount })
const states = (...args: Parameters<typeof markDuplicates>) => markDuplicates(...args).map((r) => r.state)

test('a Bizum of +200 € is not the 200 € sent to savings that same day', () => {
  const saved = [T('Ahorro', { type: 'investment', account: 'Hucha' })]
  const r = markDuplicates([row(200, 'Bizum de Ana'), row(-200, 'Traspaso a Hucha')], saved, 'Nómina', 'Nómina')
  assert.deepEqual(r.map((x) => x.state), ['new', 'duplicate'])
  assert.equal(r[1].match?.id, 'Ahorro')
  // Nor a suspected one some days later.
  assert.deepEqual(states([row(200, 'Bizum de Ana', '2026-12-03')], saved, 'Nómina', 'Nómina'), ['new'])
})

test('a savings transfer is money in on the savings account, and nothing on a third one', () => {
  const saved = [T('Ahorro', { type: 'investment', account: 'Hucha' })]
  assert.deepEqual(states([row(200), row(-200)], saved, 'Hucha', 'Nómina'), ['duplicate', 'new'])
  assert.deepEqual(states([row(200), row(-200)], saved, 'Visa', 'Nómina'), ['new', 'new'])
  // Without savings accounts it is noted on the primary one: still money out.
  assert.deepEqual(states([row(200), row(-200)], [T('Ahorro', { type: 'investment' })], 'Nómina', 'Nómina'), ['new', 'duplicate'])
})

test('bank amounts: text as it is written in Spain, numeric cells as they are', () => {
  assert.equal(parseBankAmount('1.234'), 1234)
  assert.equal(parseBankAmount('-1.234,5'), -1234.5)
  assert.equal(parseBankAmount(1.234), 1.23)
  assert.equal(parseBankAmount(-1234.56), -1234.56)
  assert.equal(parseBankAmount('Total'), null)
  assert.equal(parseBankAmount(null), null)
  const s = parseStatement(parseCsv('Fecha;Concepto;Importe\n01/12/2026;Nómina;1.234\n02/12/2026;Café;-3,20 €'))
  assert.deepEqual(s.rows.map((r) => r.amount), [1234, -3.2])
})
