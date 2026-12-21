import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyFilters, causeFor, dashboard, fitReasons, isBuiltIn, reasonLabel, gamesOfScore, liveRecord, reasonsOf, resultOfScore, scoreOf, tone, tournamentSession, type LogEntry } from './quickLog.ts'

const e = (o: Partial<LogEntry>): LogEntry => ({
  key: Math.random().toString(36), source: 'match', id: 'x', date: '2026-12-15', created: '', deckId: 'd1', format: 'bo1', result: 'win', games: [], first: null,
  session: 'testing', rival: 'gardevoir', rivalName: 'Gardevoir', rivalIcons: [], reasons: [], lesson: '', mulls: 0, oppMulls: 0, tournamentId: null, round: null, ...o,
})

test('scores: one tap gives the result and the games, first only for game 1', () => {
  assert.equal(resultOfScore('2-1'), 'win')
  assert.equal(resultOfScore('1-2'), 'loss')
  assert.equal(resultOfScore('1-1'), 'tie')
  assert.deepEqual(gamesOfScore('0-2', true).map((g) => [g.result, g.first]), [['loss', true], ['loss', null]])
  assert.equal(gamesOfScore('2-1', null).length, 3)
  assert.equal(scoreOf('bo3', 'win', gamesOfScore('2-1', null)), '2-1')
  assert.equal(scoreOf('bo3', 'win', [{ result: 'win', first: null }]), null)
  assert.equal(scoreOf('bo1', 'loss', []), 'L')
})

test('old single cause is read as the new reasons, and kept in sync on save', () => {
  assert.deepEqual(reasonsOf({ cause: 'mulligan' }), ['brick'])
  assert.deepEqual(reasonsOf({ cause: 'prized' }), ['rng'])
  assert.deepEqual(reasonsOf({ cause: 'outplayed' }), ['Rival jugó mejor'])
  assert.deepEqual(reasonsOf({ reasons: ['time'], cause: 'misplay' }), ['time'])
  assert.deepEqual(reasonsOf({}), [])
  assert.equal(causeFor(['rng', 'misplay']), 'misplay')
  assert.equal(causeFor(['brick'], 'mulligan'), 'mulligan')
  assert.equal(causeFor(['rng'], 'prized'), 'prized')
  assert.equal(causeFor(['matchup'], 'prized'), '')
})

test('tournament rounds take the session from the kind of event', () => {
  assert.equal(tournamentSession('league_challenge', 'in_person'), 'local')
  assert.equal(tournamentSession('regional', 'in_person'), 'tournament')
  assert.equal(tournamentSession('other', 'online'), 'online')
})

test('dashboard: records, matchups with their top loss reason and the reason breakdown', () => {
  const d = dashboard([
    e({ result: 'win', first: true }),
    e({ result: 'loss', first: false, reasons: ['misplay', 'brick'] }),
    e({ result: 'loss', format: 'bo3', reasons: ['misplay'] }),
    e({ result: 'loss', rival: 'dragapult', rivalName: 'Dragapult' }),
    e({ result: 'tie', rival: '' }),
  ])
  assert.deepEqual(d.all, { w: 1, l: 3, t: 1 })
  assert.deepEqual(d.bo3, { w: 0, l: 1, t: 0 })
  assert.deepEqual(d.first, { w: 1, l: 0, t: 0 })
  assert.deepEqual(d.second, { w: 0, l: 1, t: 0 })
  assert.equal(d.losses, 3)
  assert.equal(d.tagged, 2)
  assert.deepEqual(d.reasons.map((r) => [r.reason, r.n, Math.round(r.share)]), [['misplay', 2, 67], ['brick', 1, 33]])
  const g = d.matchups[0]
  assert.equal(g.rival, 'gardevoir')
  assert.equal(Math.round(g.rate!), 33)
  assert.deepEqual(g.top, { reason: 'misplay', n: 2 })
  assert.equal(d.matchups.find((m) => m.rival === '')!.name, 'Sin identificar')
  assert.equal(tone(30), 'bad')
  assert.equal(tone(50), 'warn')
  assert.equal(tone(60), 'good')
})

test('filters by list, session and date range; live record', () => {
  const minus = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) - n * 864e5).toISOString().slice(0, 10)
  const list = [e({ date: '2026-12-20' }), e({ date: '2026-12-01', session: 'tournament' }), e({ date: '2026-12-19', deckId: 'd2' })]
  assert.equal(applyFilters(list, { deck: '', session: '', range: '7' }, '2026-12-20', '2026-12-12', minus).length, 2)
  assert.equal(applyFilters(list, { deck: 'd1', session: '', range: 'all' }, '2026-12-20', '2026-12-12', minus).length, 2)
  assert.equal(applyFilters(list, { deck: '', session: 'tournament', range: 'all' }, '2026-12-20', '2026-12-12', minus).length, 1)
  assert.equal(applyFilters(list, { deck: '', session: '', range: 'training' }, '2026-12-20', '2026-12-12', minus).length, 2)
  const r = liveRecord([e({ result: 'win' }), e({ result: 'loss' }), e({ result: 'win' })])
  assert.equal(`${r.w}-${r.l}-${r.t}`, '2-1-0')
  assert.equal(Math.round(r.rate!), 67)
})

test('fitReasons keeps only the tags that fit the result', () => {
  assert.deepEqual(fitReasons('loss', ['concede', 'opp_concede', 'brick']), ['concede', 'brick'])
  assert.deepEqual(fitReasons('win', ['brick', 'opp_concede']), ['opp_concede'])
  assert.deepEqual(fitReasons('win', ['brick']), [])
  assert.deepEqual(fitReasons('tie', ['opp_concede']), [])
  assert.equal(reasonLabel('opp_concede'), 'El rival concede')
  assert.equal(isBuiltIn('concede'), true)
})
