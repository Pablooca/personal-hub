import { test } from 'node:test'
import assert from 'node:assert/strict'
import { trainingPlan } from './trainingPlan.ts'

test('training plan: phases, milestones, no rival-specific goals', () => {
  const plan = trainingPlan('2026-12-12')
  assert.equal(plan[0].date, '2026-12-12')
  assert.equal(plan.at(-1)!.date, '2027-01-31')
  const at = (d: string) => plan.find((p) => p.date === d)!
  assert.equal(at('2026-12-15').phase, 'explore')
  assert.equal(at('2027-01-03').title, 'Elige mazo')
  assert.equal(at('2027-01-24').title, 'Congela la lista')
  assert.equal(at('2027-01-20').phase, 'tune')
  assert.equal(at('2027-01-12').phase, 'focus')
  assert.equal(at('2027-01-27').phase, 'freeze')
  assert.equal(at('2027-01-29').kind, 'travel')
  assert.equal(at('2027-01-30').kind, 'event')
  assert.equal(at('2026-12-25').kind, 'light')
  assert.ok(at('2026-12-21').games > at('2026-12-15').games) // holidays: more volume
  for (const d of plan) for (const t of d.tasks) assert.ok(!/\b(contra|vs\.?) (Dragapult|Gardevoir|Zoroark|Slowking)/i.test(t), t)
})
