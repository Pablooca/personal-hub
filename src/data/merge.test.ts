import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cascadeRemove, emptyDataset } from './dataset.ts'
import { classifyError } from './errors.ts'
import { restoreRemoved, revertPatch, revertRows } from './merge.ts'
import type { Dataset } from '../lib/types'

const data = (d: object) => ({ ...emptyDataset(), ...d }) as unknown as Dataset

test('regression: a failed delete brings back only its rows and keeps what was edited meanwhile', () => {
  const before = data({
    projects: [{ id: 'p1' }, { id: 'p2', title: 'old' }, { id: 'p3' }],
    project_tasks: [{ id: 't1', project_id: 'p1' }, { id: 't2', project_id: 'p2', title: 'old' }],
  })
  const removed = cascadeRemove(before, 'projects', new Set(['p1']))
  const now = { ...removed, projects: [{ id: 'p2', title: 'edited' }, { id: 'p3' }, { id: 'new' }], project_tasks: [{ id: 't2', project_id: 'p2', title: 'edited' }] } as unknown as Dataset
  const { data: after, touched } = restoreRemoved(now, before, 'projects', new Set(['p1']))
  assert.deepEqual(after.projects as unknown, [{ id: 'p1' }, { id: 'p2', title: 'edited' }, { id: 'p3' }, { id: 'new' }])
  assert.deepEqual(after.project_tasks as unknown, [{ id: 't1', project_id: 'p1' }, { id: 't2', project_id: 'p2', title: 'edited' }])
  assert.deepEqual(touched.map(([t, rows]) => [t, rows.map((r) => r.id)]), [['projects', ['p1']], ['project_tasks', ['t1']]])
})

test('cleared links come back, unless the row was linked to something else or deleted meanwhile', () => {
  const before = data({ tcg_decks: [{ id: 'd' }], tournaments: [{ id: 'a', deck_id: 'd', name: 'x' }, { id: 'b', deck_id: 'd' }, { id: 'c', deck_id: 'd' }] })
  const now = data({ tournaments: [{ id: 'a', deck_id: null, name: 'renamed' }, { id: 'b', deck_id: 'other' }] })
  const { data: after } = restoreRemoved(now, before, 'tcg_decks', new Set(['d']))
  assert.deepEqual(after.tournaments as unknown, [{ id: 'a', deck_id: 'd', name: 'renamed' }, { id: 'b', deck_id: 'other' }])
  assert.equal(after.tcg_decks.length, 1)
})

test('a failed update gives back only its own fields, and not those edited again since', () => {
  const before = { id: 'x', title: 'a', status: 'todo', notes: 'n' }
  const patch = { title: 'b', status: 'done', extra: 1 }
  const now = { ...before, ...patch, title: 'c', notes: 'typed meanwhile' }
  assert.deepEqual(revertPatch(now, before, patch), { id: 'x', title: 'c', status: 'todo', notes: 'typed meanwhile' })
})

test('a failed updateWhere leaves other rows and fields alone', () => {
  const before = data({ events: [{ id: '1', series_id: 's', title: 'a', is_completed: false }, { id: '2', title: 'z' }] })
  const now = data({ events: [{ id: '1', series_id: 's', title: 'b', is_completed: true }, { id: '2', title: 'y' }] })
  assert.deepEqual(revertRows(now, before, 'events', new Set(['1']), { title: 'b' }).events as unknown, [{ id: '1', series_id: 's', title: 'a', is_completed: true }, { id: '2', title: 'y' }])
})

test('errors: what is worth sending again and what is not', () => {
  const t = (code: string, status: number, message = 'x') => classifyError({ code, status, message })
  for (const [c, s] of [['', 0], ['', 500], ['', 503], ['', 429], ['', 408], ['', 401], ['', 404], ['PGRST303', 401], ['PGRST002', 503], ['57014', 500], ['40001', 500], ['XX000', 500]] as const) assert.equal(t(c, s), 'transient', `${c} ${s}`)
  for (const [c, s] of [['23514', 400], ['23503', 409], ['22001', 400], ['42703', 400], ['42P01', 404], ['PGRST204', 400], ['PGRST205', 404], ['PGRST116', 406], ['P0001', 400], ['', 413]] as const) assert.equal(t(c, s), 'refused', `${c} ${s}`)
  assert.equal(t('42501', 403), 'permission')
  assert.equal(t('42501', 401), 'transient')
  assert.equal(classifyError(new Error('something odd')), 'transient')
})
