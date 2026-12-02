import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bmi, bmiCategory, clock, fmtHm, healthyRange, inBed, nightReport, parseNum, sleepPeriod, stepSummary, weightRows, weightSummary } from './health.ts'
import type { SleepLog, StepLog, WeightLog } from './types.ts'

const W = (date: string, kg: number, time = '08:00'): WeightLog => ({ id: date + time, date, time, weight_kg: kg, notes: '', created_at: '' })
const S = (date: string, o: Partial<SleepLog> = {}): SleepLog => ({ id: date, date, total_minutes: 450, deep_minutes: 80, light_minutes: 260, rem_minutes: 110, bedtime: '23:30', wake_time: '07:30', resting_hr: 55, avg_breath: 14, min_breath: 12, notes: '', created_at: '', ...o })

test('BMI and its WHO category', () => {
  assert.equal(Math.round(bmi(70, 175)! * 10) / 10, 22.9)
  assert.equal(bmiCategory(22.9).label, 'Peso normal')
  assert.equal(bmiCategory(27).label, 'Sobrepeso')
  assert.equal(bmi(70, null), null)
  const [lo, hi] = healthyRange(175)
  assert.ok(lo > 56 && lo < 57 && hi > 76 && hi < 77)
})

test('weight: change against the previous weigh-in, same day ordered by time', () => {
  const rows = weightRows([W('2026-11-02', 71), W('2026-11-01', 72), W('2026-11-02', 70.6, '07:00')], 175)
  assert.deepEqual(rows.map((r) => r.log.weight_kg), [72, 70.6, 71])
  assert.equal(rows[0].delta, null)
  assert.equal(Math.round(rows[1].delta! * 10) / 10, -1.4)
  assert.equal(Math.round(rows[2].delta! * 10) / 10, 0.4)
})

test('weight: weekly trend, 7/30-day change and goal ETA', () => {
  const logs = Array.from({ length: 29 }, (_, i) => W(`2026-11-${String(i + 1).padStart(2, '0')}`, 80 - i * 0.07))
  const s = weightSummary(logs, { height_cm: 180, target_weight: 76 })
  assert.ok(Math.abs(s.trend! + 0.49) < 0.02, `trend ${s.trend}`)
  assert.ok(Math.abs(s.change7! + 0.49) < 0.02)
  assert.ok(s.findings.some((f) => f.title.startsWith('Faltan') && /semanas/.test(f.text)))
  assert.ok(s.findings.some((f) => f.title.startsWith('IMC')))
})

test('sleep: time in bed across midnight and a good night scores high', () => {
  assert.equal(inBed({ bedtime: '23:30', wake_time: '07:30' }), 480)
  assert.equal(inBed({ bedtime: '01:00', wake_time: '08:15' }), 435)
  assert.equal(clock('7:05'), 425)
  const r = nightReport(S('2026-11-20'), [], 480)
  assert.ok(r.score >= 85, `score ${r.score}`)
  assert.ok(r.findings.some((f) => f.title.startsWith('Eficiencia 94')))
})

test('sleep: short night with little deep sleep and a pulse above baseline', () => {
  const history = Array.from({ length: 10 }, (_, i) => S(`2026-11-${String(i + 1).padStart(2, '0')}`))
  const bad = S('2026-11-12', { total_minutes: 320, deep_minutes: 25, rem_minutes: 45, light_minutes: 250, bedtime: '01:10', wake_time: '07:30', resting_hr: 62 })
  const r = nightReport(bad, [...history, bad], 480)
  assert.ok(r.score < 50, `score ${r.score}`)
  assert.equal(r.findings.find((f) => f.title.startsWith('Pulso'))!.level, 'poor')
  assert.equal(r.findings.find((f) => f.title.startsWith('Sueño profundo'))!.level, 'poor')
})

test('sleep week: debt and bedtime regularity across midnight', () => {
  const list = [S('2026-11-24', { bedtime: '23:40', total_minutes: 420 }), S('2026-11-25', { bedtime: '00:20', total_minutes: 400 }), S('2026-11-26', { bedtime: '23:50', total_minutes: 480 })]
  const w = sleepPeriod(list, '2026-11-26', 480)
  assert.equal(w.debt, 60 + 80)
  assert.ok(w.bedtimeSd! < 20, `sd ${w.bedtimeSd}`)
  assert.equal(fmtHm(w.debt), '2 h 20 min')
})

test('steps: weekly average, goal days and stride', () => {
  const logs: StepLog[] = Array.from({ length: 7 }, (_, i) => ({ id: String(i), date: `2026-11-${20 + i}`, steps: 6000 + i * 1000, distance_km: (6000 + i * 1000) * 0.0007, created_at: '' }))
  const s = stepSummary(logs, '2026-11-26', 10000)
  assert.equal(s.avg7, 9000)
  assert.equal(s.daysAtGoal7, 3)
  assert.equal(Math.round(s.stride! * 100), 70)
})

test('numbers typed with a comma', () => {
  assert.equal(parseNum('72,4'), 72.4)
  assert.equal(parseNum(''), null)
})
