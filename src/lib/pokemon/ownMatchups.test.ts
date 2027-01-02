import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { MetaDeck } from './meta.ts'
import { ownMatchups } from './ownMatchups.ts'
import type { Match } from './stats.ts'

const decks = [['a', 50], ['b', 30], ['other', 20]].map(([id, p1]) => ({ id, name: id, icons: [], p1 }) as unknown as MetaDeck)
const ms = (rival: string, results: string) => [...results].map((c) => ({ r: { opponent_archetype: rival, result: { w: 'win', l: 'loss', t: 'tie' }[c] } }) as unknown as Match)
const own = (...list: Match[][]) => ownMatchups(list.flat(), (r) => r.opponent_archetype, decks)

test('without matches it stays at 50 %', () => {
  assert.deepEqual(own(), { pct: 50, base: 50, n: 0, ties: 0, outside: 0, covered: 0, rivals: [] })
})

test('ties are counted apart and move nothing', () => {
  const a = own(ms('a', 'wwwwwwl'))
  const b = own(ms('a', 'wwwwwwlttt'))
  assert.deepEqual([b.pct, b.n, b.ties], [a.pct, 7, 3])
})

test('beating a rare deck is worth less than beating a common one', () => {
  const win = 'w'.repeat(10)
  const loss = 'l'.repeat(10)
  const common = own(ms('a', win), ms('b', loss))
  const rare = own(ms('a', loss), ms('b', win))
  assert.equal(common.base, rare.base)
  assert.ok(common.pct > common.base && rare.pct < rare.base)
  // (10 + 6) / 22 against half the field, 6 / 22 against 30 %, 50 % against the rest.
  assert.equal(common.pct, Math.round(100 * (0.5 * (16 / 22) + 0.3 * (6 / 22) + 0.2 * 0.5)))
})

test('one win barely moves it, and unknown rivals or «Other» only count in the overall rate', () => {
  assert.ok(own(ms('a', 'w')).pct <= 54)
  const o = own(ms('other', 'ww'), ms('', 'l'), ms('b', 'w'))
  assert.deepEqual([o.n, o.outside, o.covered, o.rivals.map((r) => r.id)], [1, 3, 30, ['b']])
})
