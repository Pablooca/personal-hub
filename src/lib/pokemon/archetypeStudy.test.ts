import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cardBreakdown, matchups, overall, ranked, techImpact, toPtcgl, winRate, type StudyList, type StudyRound } from './archetypeStudy.ts'

const R = (res: StudyRound['res'], deck: string | null, extra: Partial<StudyRound> = {}): StudyRound => ({ r: 1, ph: 1, res, deck, opp: 'x', ...extra })
const L = (id: string, cards: StudyList['cards'], rounds: StudyRound[], o: Partial<StudyList> = {}): StudyList => ({ id, ev: 'e', player: id, country: '', place: null, w: 0, l: 0, t: 0, stage: null, variant: 'v', cards, pid: '', rounds, ...o })

const a = L('a', [[4, 'Riolu', 'MEG', '76', 'pokemon'], [1, 'Tech', 'X', '1', 'trainer']], [R('W', 'drag'), R('W', 'drag'), R('L', 'box'), R('W', null, { bye: true })])
const b = L('b', [[3, 'Riolu', 'MEG', '76', 'pokemon'], [1, 'Riolu', 'PRE', '50', 'pokemon']], [R('L', 'drag'), R('T', 'box')])
const c = L('c', [[2, 'Riolu', 'MEG', '76', 'pokemon']], [R('L', 'drag')])

test('card breakdown adds prints of the same name and finds the mode', () => {
  const rows = cardBreakdown([a, b, c])
  const riolu = rows.find((r) => r.name === 'Riolu')!
  assert.equal(riolu.lists, 3)
  assert.equal(riolu.share, 1)
  assert.equal(riolu.mode, 4) // 4, 4, 2: two lists play four copies
  assert.equal(riolu.counts[4], 2)
  assert.ok(Math.abs(riolu.avg - 10 / 3) < 1e-9)
  assert.equal(rows.find((r) => r.name === 'Tech')!.share, 1 / 3)
  // Prints: MEG 76 in the three lists, PRE 50 only in b.
  assert.deepEqual(riolu.prints.map((p) => [p.set, p.number, p.lists, p.mode]), [['MEG', '76', 3, 4], ['PRE', '50', 1, 1]])
})

test('records leave byes out and count ties as half a win', () => {
  const all = overall([a, b, c])
  assert.deepEqual(all, { w: 2, l: 3, t: 1 })
  assert.equal(winRate(all), 2.5 / 6)
  const m = matchups([a, b, c])
  assert.equal(m[0].deck, 'drag')
  assert.deepEqual([m[0].w, m[0].l, m[0].t], [2, 2, 0])
  assert.equal(m.find((x) => x.deck === null), undefined)
})

test('tech impact compares lists with and without the card', () => {
  const t = techImpact([a, b, c], 'Tech', 1)
  assert.deepEqual(t.with, { w: 2, l: 1, t: 0 })
  assert.deepEqual(t.without, { w: 0, l: 2, t: 1 })
  assert.equal(t.best?.deck, 'drag')
})

test('ranking puts top cuts first and the PTCGL export has the three sections', () => {
  const r = ranked([L('x', [], [], { place: 3 }), L('y', [], [], { stage: 'top', place: 8 }), L('z', [], [], { stage: 'day2', place: 100 })], [{ id: 'e', kind: 'regional', name: '', date: '', players: 1000 }])
  assert.deepEqual(r.map((l) => l.id), ['y', 'z', 'x'])
  assert.equal(toPtcgl(b.cards), 'Pokémon: 4\n3 Riolu MEG 76\n1 Riolu PRE 50')
})

test('round half down and builds grouped around real lists', async () => {
  const { roundHalfDown, builds } = await import('./archetypeStudy.ts')
  assert.deepEqual([2.5, 2.6, 3.4, 3.55, 4].map(roundHalfDown), [2, 3, 3, 4, 4])
  const base: StudyList['cards'] = [[4, 'Riolu', 'MEG', '76', 'pokemon'], [3, 'Mega Lucario ex', 'MEG', '77', 'pokemon']]
  const hari: StudyList['cards'] = [...base, [2, 'Makuhita', 'MEG', '72', 'pokemon'], [2, 'Hariyama', 'MEG', '73', 'pokemon']]
  const duns: StudyList['cards'] = [...base, [2, 'Dunsparce', 'JTG', '120', 'pokemon'], [2, 'Dudunsparce', 'TEF', '129', 'pokemon']]
  const ls = [L('h1', hari, []), L('h2', hari, []), L('h3', hari, []), L('d1', duns, []), L('d2', duns, []), L('b1', base, [])]
  const out = builds(ls, 2)
  assert.equal(out.length, 2)
  const first = out[0].lists.map((l) => l.id)
  assert.ok(['h1', 'h2', 'h3'].every((x) => first.includes(x)) && !first.some((x) => x.startsWith('d')))
  assert.ok(out[0].marks.some((m) => m.name === 'Hariyama' && m.diff > 0))
  assert.ok(ls.includes(out[1].medoid))
})
