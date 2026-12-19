import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_PLANNER, entries, examPressure, fmtMinutes, loadByDay, rebalance, settingsOf, weekStartKey } from './dailyPlan.ts'
import type { DailyBlock, PlannerSettings, StudyAssessment, StudyPlanItem } from './types.ts'

const item = (o: Partial<StudyPlanItem>): StudyPlanItem => ({
  id: Math.random().toString(36).slice(2), plan_id: 'p', subject_id: 's', topic_id: null, test_id: null, kind: 'study', date: '2026-11-30', end_date: null, title: 'ML · UA2 T02', notes: '', is_done: false, origin: '', created_at: '', ...o,
})
const block = (o: Partial<DailyBlock>): DailyBlock => ({
  id: Math.random().toString(36).slice(2), date: '2026-11-30', source: 'master', task: 'other', title: 'Repaso', detail: '', minutes: 30, spent_minutes: 0, is_done: false, plan_item_id: null, subject_id: null, language: null, lesson: '', origin: 'manual', created_at: '', ...o,
})
const S = { ...DEFAULT_PLANNER, id: null }

test('settings: defaults and the 10 h cap', () => {
  assert.equal(settingsOf([]).weekly_minutes, 390)
  assert.equal(settingsOf([{ ...DEFAULT_PLANNER, id: 'x', created_at: '', weekly_minutes: 900 } as PlannerSettings]).weekly_minutes, 600)
})

test('weeks start on Monday', () => {
  assert.equal(weekStartKey('2026-12-06'), '2026-11-30') // Sunday
  assert.equal(weekStartKey('2026-11-30'), '2026-11-30')
})

test('Master tasks and own blocks in one list; a mirror row keeps the real minutes', () => {
  const i = item({ kind: 'review' })
  const list = entries([i, item({ kind: 'goal' })], [block({}), block({ source: 'master', plan_item_id: i.id, minutes: 40, spent_minutes: 35 })], '2026-11-30', '2026-12-06')
  assert.equal(list.length, 2)
  assert.deepEqual([list[0].source, list[0].minutes, list[0].spent], ['master', 40, 35])
  assert.equal(loadByDay(list).get('2026-11-30'), 70)
})

test('exams of the Master are detected; old language blocks are not part of the plan', () => {
  const exam: StudyAssessment = { id: 'e', subject_id: 's', name: 'Final', weight: 60, grade: null, kind: 'exam', due_at: '2026-12-09T09:00:00Z', is_done: false, created_at: '' }
  const p = examPressure([exam], '2026-11-30', (iso) => iso.slice(0, 10))
  assert.ok(p.active && p.subjects.has('s'))
  const list = entries([], [block({ source: 'language', language: 'de', origin: 'auto' }), block({})], '2026-11-30', '2026-12-06')
  assert.deepEqual(list.map((e) => e.source), ['master'])
})

test('rebalance: late blocks go to the days left this week, or next week when full', () => {
  const late = block({ date: '2026-11-30', minutes: 30 })
  const lateMaster = item({ date: '2026-12-01', kind: 'study' })
  const all = entries([lateMaster], [late, block({ date: '2026-12-03', minutes: 80 })], '2026-11-23', '2026-12-13')
  const moves = rebalance(all, '2026-12-03', S, () => null)
  assert.equal(moves.length, 2)
  assert.ok(moves.every((m) => m.to >= '2026-12-03' && m.to <= '2026-12-06'))
  assert.ok(moves.every((m) => m.to !== '2026-12-03'), 'Thursday has no room left')

  // Sunday evening, Sunday full: next week.
  const full = entries([], [block({ date: '2026-12-05', minutes: 30 }), block({ date: '2026-12-06', minutes: 90 })], '2026-11-30', '2026-12-13')
  assert.equal(rebalance(full, '2026-12-06', S, () => null)[0].to, '2026-12-07')
  // A Master task never passes the day before its exam.
  const capped = entries([item({ date: '2026-12-05' })], [block({ date: '2026-12-06', minutes: 90 })], '2026-11-30', '2026-12-13')
  assert.equal(rebalance(capped, '2026-12-06', S, () => '2026-12-06')[0].to, '2026-12-06')
})

test('minutes', () => {
  assert.equal(fmtMinutes(45), '45 min')
  assert.equal(fmtMinutes(90), '1 h 30 min')
  assert.equal(fmtMinutes(120), '2 h')
})

test('rebalance: late first passes are not piled on one day', () => {
  const late = Array.from({ length: 4 }, (_, k) => item({ date: '2026-11-30', title: `ML Tema ${k + 1} · 1ª vuelta`, kind: 'study' }))
  const all = entries(late, [], '2026-11-23', '2026-12-13')
  const per = new Map<string, number>()
  for (const m of rebalance(all, '2026-12-01', { ...S, max_daily_minutes: 300 }, () => null)) per.set(m.to, (per.get(m.to) ?? 0) + 1)
  for (const [d, n] of per) assert.ok(n <= (['2026-12-05', '2026-12-06'].includes(d) ? 2 : 1), `${d}: ${n}`)
})
