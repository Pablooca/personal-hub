import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blindSpots, consistencyIndex, coverage, ladderShares, rate3, selfDefeatRate, trainStats, trueWinrate, weekOf, type TrainGame } from './training.ts'

const g = (result: TrainGame['result'], rival: string | null, o: Partial<TrainGame> = {}): TrainGame => ({ result, format: 'bo1', wentFirst: null, cause: '', rival, date: '2026-12-10', ...o })

test('training stats: first/second, causes, weighting and blind spots', () => {
  const s = trainStats([
    g('win', 'a', { wentFirst: true }),
    g('win', 'a', { wentFirst: true, format: 'bo3' }),
    g('loss', 'a', { wentFirst: false, cause: 'brick' }),
    g('loss', 'rogue', { wentFirst: false, cause: 'outplayed' }),
    g('tie', 'rogue'),
    g('loss', null, { cause: 'misplay' }),
  ])
  assert.equal(s.games, 6)
  assert.deepEqual(s.first, { w: 2, t: 0, l: 0 })
  assert.deepEqual(s.second, { w: 0, t: 0, l: 2 })
  assert.deepEqual(s.weighted.get('a'), { w: 1.5, t: 0, l: 0.5 })
  assert.equal(s.selfLosses, 2)
  assert.equal(selfDefeatRate(s), (2 / 3) * 100)
  assert.equal(consistencyIndex(s), (1 - 2 / 6) * 100)
  assert.equal(rate3(s.all), ((2 + 1 / 3) / 6) * 100)
  const shares = new Map([['a', 20], ['b', 10], ['rogue', 0.5]])
  assert.deepEqual(blindSpots(shares, s).map((b) => b.id), ['a', 'b'])
  assert.equal(blindSpots(shares, s, 3, 3).length, 1)
  assert.equal(coverage(shares, s, 3), (20 / 30.5) * 100)
  assert.equal(ladderShares(s).get('rogue'), 40)
  // Beating rogues does not inflate the tournament-weighted win rate.
  assert.equal(trueWinrate(new Map([['a', 90], ['rogue', 10]]), (id) => (id === 'a' ? 0.4 : 1)), 46)
  assert.equal(weekOf('2026-12-13'), '2026-12-07')
})
