import { test } from 'node:test'
import assert from 'node:assert/strict'
import { customRivalIncomplete, logFields, type LogFields } from './matchRow.ts'

/** Open a saved game in the long form and save it without touching anything. */
const resave = <T extends LogFields & { result: 'win' | 'loss' | 'tie' }>(row: T): T => ({
  ...row,
  ...logFields({ result: row.result, reasons: row.reasons ?? [], lesson: row.lesson ?? '', mulls: row.mulligans ?? 0, oppMulls: row.opp_mulligans ?? 0 }, row),
})

test('editing in the long form keeps the note QuickLog wrote on a win or a tie', () => {
  const win = { result: 'win' as const, lesson: 'Guardar el Boss para el turno 4', reasons: ['opp_concede'], mulligans: 1, opp_mulligans: 2, session: 'online' }
  assert.deepEqual(resave(win), win)
  const tie = { result: 'tie' as const, lesson: 'Jugar más rápido', reasons: [], session: 'local' }
  assert.deepEqual(resave(tie), tie)
  const loss = { result: 'loss' as const, lesson: 'No banquear dos', reasons: ['misplay', 'Rival jugó mejor'] }
  assert.deepEqual(resave(loss), loss)
})

test('correcting a loss to a win keeps the note and drops the loss reasons', () => {
  const f = logFields({ result: 'win', reasons: ['brick'], lesson: 'Nota', mulls: 0, oppMulls: 0 }, { reasons: ['brick'], lesson: 'Nota' })
  assert.deepEqual(f, { reasons: [], lesson: 'Nota' })
})

test('a note can still be cleared, and empty fields are not sent for new games', () => {
  assert.deepEqual(logFields({ result: 'win', reasons: [], lesson: ' ', mulls: 0, oppMulls: 0 }, { lesson: 'x' }), { lesson: '' })
  assert.deepEqual(logFields({ result: 'win', reasons: [], lesson: '', mulls: 0, oppMulls: 0 }, null), {})
  assert.deepEqual(logFields({ result: null, reasons: ['brick'], lesson: '', mulls: 2, oppMulls: 0 }, { mulligans: 2 }), { mulligans: 0 })
})

test('a custom rival is fine with a name or with icons', () => {
  assert.equal(customRivalIncomplete({ id: 'other', icons: [], name: 'Mi mazo raro' }), false)
  assert.equal(customRivalIncomplete({ id: 'other', icons: ['pikachu'], name: '' }), false)
  assert.equal(customRivalIncomplete({ id: 'other', icons: [], name: ' ' }), true)
  assert.equal(customRivalIncomplete({ id: '', icons: [], name: '' }), false)
})
