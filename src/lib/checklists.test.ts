import { test } from 'node:test'
import assert from 'node:assert/strict'
import { planTicks, tickedIn } from './checklists.ts'
import type { ProjectChecklist } from './types'

const row = (id: string, project_id: string, ticked: string[], sheet_id = 'kickoff'): ProjectChecklist => ({ id, project_id, sheet_id, ticked, created_at: '' })

test('each project has its own ticks', () => {
  const rows = [row('1', 'p', ['a']), row('2', 'q', ['b']), row('3', 'p', ['c'], 'production')]
  assert.deepEqual([...tickedIn(rows, 'p', 'kickoff')], ['a'])
  assert.deepEqual([...tickedIn(rows, 'z', 'kickoff')], [])
})

test('ticking creates the row once and then only adds', () => {
  assert.deepEqual(planTicks([], 'p', 'kickoff', ['a', 'a'], true), { create: { project_id: 'p', sheet_id: 'kickoff', ticked: ['a'] }, update: [] })
  const rows = [row('1', 'p', ['a'])]
  assert.deepEqual(planTicks(rows, 'p', 'kickoff', ['a', 'b'], true), { create: null, update: [{ id: '1', patch: { ticked: ['a', 'b'] } }] })
  assert.deepEqual(planTicks(rows, 'p', 'kickoff', ['a'], true), { create: null, update: [] })
})

test('two rows made without connection count together and untick in both', () => {
  const rows = [row('1', 'p', ['a', 'b']), row('2', 'p', ['b', 'c'])]
  assert.deepEqual([...tickedIn(rows, 'p', 'kickoff')].sort(), ['a', 'b', 'c'])
  assert.deepEqual(planTicks(rows, 'p', 'kickoff', ['b'], false).update, [{ id: '1', patch: { ticked: ['a'] } }, { id: '2', patch: { ticked: ['c'] } }])
})
