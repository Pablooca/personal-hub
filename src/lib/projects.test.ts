import { test } from 'node:test'
import assert from 'node:assert/strict'
import { overviewProjects, pinnedProjects } from './projects.ts'
import type { Project } from './types.ts'

const p = (id: string, o: Partial<Project> = {}) => ({ id, status: 'in_progress', deadline: null, pinned_at: null, ...o }) as Project
const ids = (l: Project[]) => l.map((x) => x.id).join('')

test('without pins: the active ones with the closest deadline, 4 at most', () => {
  const list = [p('a'), p('b', { deadline: '2027-02-01' }), p('c', { deadline: '2027-01-01' }), p('d', { status: 'completed' }), p('e', { status: 'review' }), p('f')]
  assert.equal(ids(overviewProjects(list)), 'cbae')
})

test('with pins: only those, in pin order; a finished one frees its place', () => {
  const list = [
    p('a', { pinned_at: '2026-12-15T10:00:02.000Z' }),
    p('b', { deadline: '2026-12-16' }),
    // Postgres and the browser write the same instant differently.
    p('c', { pinned_at: '2026-12-15T10:00:01+00:00' }),
    p('d', { pinned_at: '2026-12-15T10:00:00Z', status: 'completed' }),
  ]
  assert.equal(ids(overviewProjects(list)), 'ca')
  assert.equal(pinnedProjects(list).length, 2)
})
