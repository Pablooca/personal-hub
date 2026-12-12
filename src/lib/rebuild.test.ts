import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rebuildPlan, weeklyGoals, type RebuildSubject } from './rebuild.ts'

const topic = (id: string, extra = {}) => ({ id, name: `Tema ${id}`, pages: 10, highlighted: false, studied: false, reviews: 0, last_studied: null, final_pass: false, ...extra })
const subject = (id: string, exam: string | null, n: number): RebuildSubject => ({
  id, label: id.toUpperCase(), exam, carry: [],
  topics: Array.from({ length: n }, (_, i) => topic(`${id}${i + 1}`)),
  tests: [{ id: `${id}-g`, name: 'global', topic_id: null, kind: 'global', level: null }],
})
const off = new Map([['2026-12-24', 'Nochebuena'], ['2026-12-25', 'Navidad']])
const minutes = (d: string) => (off.has(d) ? 0 : d < '2027-01-07' ? 120 : 60)

test('rebuild: nothing before the start, nothing on days off, order inside each topic', () => {
  const r = rebuildPlan({ planId: 'p', start: '2026-12-19', last: '2027-02-10', subjects: [subject('a', '2027-02-01', 6), subject('b', '2027-02-11', 6)], dayMinutes: minutes, daysOff: off })
  assert.ok(r.rows.every((x) => x.date >= '2026-12-19' && x.date <= '2027-02-10'))
  assert.ok(r.rows.filter((x) => off.has(x.date)).every((x) => x.kind === 'rest'))
  assert.equal(r.overflow, 0)
  for (const id of ['a1', 'b3']) {
    const mine = r.rows.filter((x) => x.topic_id === id)
    const sub = mine.find((x) => x.title.includes('subrayado'))!.date
    const first = mine.find((x) => x.title.includes('1ª vuelta'))!.date
    const testDay = mine.find((x) => x.kind === 'test')!.date
    assert.ok(sub < first && first < testDay, `${id}: ${sub} ${first} ${testDay}`)
  }
  // Subject a's final week: its global test and mock land between 25 Jan and 31 Jan.
  const finals = r.rows.filter((x) => x.subject_id === 'a' && (x.kind === 'mock' || x.title.startsWith('Test global')))
  assert.equal(finals.length, 2)
  assert.ok(finals.every((x) => x.date >= '2027-01-25' && x.date <= '2027-01-31'))
  // Daily minutes respected (study 45, review/test 25, mock 75).
  const per = new Map<string, number>()
  const m = { study: 45, review: 25, test: 25, mock: 75, milestone: 10, goal: 0, buffer: 0, rest: 0 } as const
  for (const x of r.rows) per.set(x.date, (per.get(x.date) ?? 0) + m[x.kind])
  for (const [d, v] of per) assert.ok(v <= Math.max(minutes(d), 75) + 10, `${d}: ${v}`)
  assert.deepEqual(r.phases.map((p) => p.name), ['Primera vuelta', 'Repaso y tests', 'Simulacros y vuelta final'])
  const goals = weeklyGoals('p', r.rows, '2026-12-19', '2027-02-10', new Map([['a', 'A'], ['b', 'B']]))
  assert.ok(goals.length >= 4 && goals.every((g) => g.kind === 'goal' && g.end_date! >= g.date))
})

test('rebuild: studied topics only get their pending review; too much work is flagged', () => {
  const s = subject('a', '2027-01-10', 2)
  s.topics[0] = topic('a1', { highlighted: true, studied: true, reviews: 0, last_studied: '2026-12-10' })
  const r = rebuildPlan({ planId: 'p', start: '2026-12-19', last: '2027-01-09', subjects: [s], dayMinutes: () => 90, daysOff: new Map() })
  assert.deepEqual(r.rows.filter((x) => x.topic_id === 'a1').map((x) => x.kind), ['review'])
  const big = rebuildPlan({ planId: 'p', start: '2026-12-19', last: '2026-12-21', subjects: [subject('a', null, 10)], dayMinutes: () => 45, daysOff: new Map() })
  assert.ok(big.overflow > 0)
})
