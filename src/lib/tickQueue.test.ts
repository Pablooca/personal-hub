import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tickQueue, type TickStore, type Wanted } from './tickQueue.ts'
import type { ProjectChecklist } from './types'

function server(ok = true) {
  let rows: ProjectChecklist[] = []
  const log: string[] = []
  const slow = () => new Promise((r) => setTimeout(r, 5))
  const store: TickStore = {
    rows: () => rows,
    async create(row) {
      log.push('create')
      await slow()
      if (!ok) return null
      const made = { id: `r${rows.length}`, created_at: '', ...row } as ProjectChecklist
      rows = [...rows, made]
      return made
    },
    async update(id, patch) {
      log.push('update')
      await slow()
      if (ok) rows = rows.map((r) => (r.id === id ? { ...r, ...patch } : r))
      return ok
    },
  }
  return { store, log, rows: () => rows }
}

test('quick taps: one list, and every tick in it', async () => {
  const s = server()
  let wanted: Wanted = new Map()
  const q = tickQueue('p', 'kickoff', s.store, (w) => (wanted = w), 1)
  void q.set(['a'], true)
  await new Promise((r) => setTimeout(r, 2)) // the first one is on its way
  void q.set(['b'], true)
  void q.set(['a'], false)
  assert.deepEqual([...wanted], [['a', false], ['b', true]])
  await q.set(['c'], true)
  assert.deepEqual(s.rows().map((r) => r.ticked), [['b', 'c']])
  assert.equal(s.log.filter((x) => x === 'create').length, 1)
  assert.equal(wanted.size, 0)
})

test('if it is refused, the tick goes away and nothing is tried again by itself', async () => {
  const s = server(false)
  let wanted: Wanted = new Map()
  await tickQueue('p', 'kickoff', s.store, (w) => (wanted = w), 1).set(['a'], true)
  assert.deepEqual([s.log, wanted.size, s.rows()], [['create'], 0, []])
})

test('two lists at once do not mix', async () => {
  const s = server()
  const [q, r] = ['p', 'q'].map((id) => tickQueue(id, 'kickoff', s.store, () => {}, 1))
  await Promise.all([q.set(['a'], true), r.set(['b'], true)])
  assert.deepEqual(s.rows().map((x) => [x.project_id, x.ticked]), [['p', ['a']], ['q', ['b']]])
})
