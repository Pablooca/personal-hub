import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_PLANNER, LANGUAGE_MINIMUM_TOTAL, entries, examPressure, fmtMinutes, loadByDay, planLanguageWeek, rebalance, settingsOf, weekBudget, weekStartKey, type LanguageTask } from './dailyPlan.ts'
import type { DailyBlock, PlannerSettings, StudyAssessment, StudyPlanItem } from './types.ts'

const item = (o: Partial<StudyPlanItem>): StudyPlanItem => ({
  id: Math.random().toString(36).slice(2), plan_id: 'p', subject_id: 's', topic_id: null, test_id: null, kind: 'study', date: '2026-11-30', end_date: null, title: 'ML · UA2 T02', notes: '', is_done: false, origin: '', created_at: '', ...o,
})
const block = (o: Partial<DailyBlock>): DailyBlock => ({
  id: Math.random().toString(36).slice(2), date: '2026-11-30', source: 'language', task: 'grammar', title: 'Alemán', detail: '', minutes: 30, spent_minutes: 0, is_done: false, plan_item_id: null, subject_id: null, language: 'de', lesson: 'de-UA01-T01', origin: 'auto', created_at: '', ...o,
})
const task = (lesson: string, kind: LanguageTask['task'], minutes = 30): LanguageTask => ({ language: 'de', lesson, task: kind, title: `${lesson} ${kind}`, detail: '', minutes })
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

test('exam weeks leave languages at the minimum', () => {
  const exam: StudyAssessment = { id: 'e', subject_id: 's', name: 'Final', weight: 60, grade: null, kind: 'exam', due_at: '2026-12-09T09:00:00Z', is_done: false, created_at: '' }
  const p = examPressure([exam], '2026-11-30', (iso) => iso.slice(0, 10))
  assert.ok(p.active && p.subjects.has('s'))
  assert.equal(weekBudget(S, 300, true, true).language, LANGUAGE_MINIMUM_TOTAL)
  assert.equal(weekBudget(S, 100, false, true).language, 290)
  assert.equal(weekBudget(S, 500, false, true).language, LANGUAGE_MINIMUM_TOTAL)
  assert.equal(weekBudget(S, 100, false, false).language, 0)
})

test('language week: fills the budget, keeps a writing, never past the daily maximum when there is room', () => {
  const queue = [task('de-UA01-T01', 'grammar'), task('de-UA01-T01', 'vocab', 25), task('de-UA01-T02', 'grammar'), task('de-UA01-T02', 'vocab', 25), task('de-UA01-T02', 'grammar'), task('de-UA01', 'writing', 40)]
  const out = planLanguageWeek({ monday: '2026-11-30', today: '2026-11-30', settings: S, budget: { total: 390, master: 300, language: 90, exam: false }, queue, maintenance: [], load: new Map([['2026-11-30', 80]]) })
  assert.ok(out.some((b) => b.task === 'writing'))
  assert.ok(out.every((b) => b.date !== '2026-11-30'), 'Monday is already full')
  const perDay = new Map<string, number>()
  for (const b of out) perDay.set(b.date, (perDay.get(b.date) ?? 0) + b.minutes)
  assert.ok([...perDay.values()].every((m) => m <= 90))
  // Order of a unit is kept.
  const g = out.findIndex((b) => b.task === 'grammar')
  const v = out.findIndex((b) => b.task === 'vocab')
  assert.ok(out[g].date <= out[v].date)
})

test('exam week: one vocabulary topic and one short writing', () => {
  const queue = [task('de-UA01-T01', 'grammar'), task('de-UA01-T01', 'vocab', 25), task('de-UA01', 'writing', 40)]
  const out = planLanguageWeek({ monday: '2026-11-30', today: '2026-12-02', settings: S, budget: { total: 390, master: 300, language: 55, exam: true }, queue, maintenance: [], load: new Map() })
  assert.deepEqual(out.map((b) => [b.task, b.minutes]), [['vocab', 25], ['writing', 30]])
  assert.ok(out.every((b) => b.date >= '2026-12-02'))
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

test('language week planned on a Sunday: only the minimum, never the whole week in one day', () => {
  const queue = [task('de-Cap01-A2', 'grammar'), task('de-Cap01-D1', 'vocab', 25), task('de-Cap01-B1', 'grammar'), task('de-Cap01-A2', 'writing', 40)]
  const out = planLanguageWeek({ monday: '2026-11-23', today: '2026-11-29', settings: S, budget: { total: 390, master: 100, language: 290, exam: false }, queue, maintenance: [], load: new Map([['2026-11-29', 70]]) })
  assert.deepEqual(out.map((b) => b.task), ['vocab'])
  assert.ok(out.every((b) => b.date === '2026-11-29'))
})
