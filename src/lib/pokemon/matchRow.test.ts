import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { customRivalIncomplete, logFields, newTcgMatch, tcgMatchFields, type LogFields, type TcgMatchForm } from './matchRow.ts'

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

const FORM: TcgMatchForm = { date: '2027-01-02', format: 'bo3', result: 'loss', games: [{ result: 'loss', first: false }, { result: 'loss', first: null }], first: null, deckId: '', opponent: ' Ana ', rival: { opponent_archetype: 'dragapult', opponent_icons: ['dragapult'], opponent_deck_name: '' }, reasons: ['brick'], lesson: '', mulls: 0, oppMulls: 0 }

test('a new game has every column that the table requires', () => {
  const schema = readFileSync(new URL('../../../supabase/schema.sql', import.meta.url), 'utf8')
  const body = schema.match(/create table if not exists public\.pokemon_matches \(([\s\S]*?)\n\);/)![1]
  const row = newTcgMatch(FORM) as unknown as Record<string, unknown>
  for (const [, col] of body.matchAll(/^ {2}(\w+)\s+\w+ not null/gm)) if (!['id', 'user_id', 'created_at'].includes(col)) assert.ok(row[col] !== undefined && row[col] !== null, col)
  assert.deepEqual([row.opponent_name, row.went_first, row.deck_id, row.cause, row.game], ['Ana', false, null, 'brick', 'tcg'])
  assert.ok(!('session' in row) && !('lesson' in row) && !('mulligans' in row), 'what is empty is not sent')
})

test('editing only writes what the form has: rival, notes and session stay', () => {
  const { rival: _, ...form } = FORM
  const patch = tcgMatchFields({ ...form, result: 'win', reasons: ['brick'] }, { reasons: ['brick'], lesson: 'x', cause: 'brick' })
  for (const k of ['opponent_archetype', 'opponent_deck_name', 'notes', 'venue', 'won_dice', 'session', 'replays']) assert.ok(!(k in patch), k)
  assert.deepEqual([patch.reasons, patch.lesson, patch.cause], [[], '', ''])
  assert.equal(tcgMatchFields(FORM, { cause: 'mulligan' }).cause, 'mulligan')
})
