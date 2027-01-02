import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BACKUP_TABLES, BACKUP_VERSION, TABLE_FIELDS, buildBackup, parseBackup, planImport } from '../lib/backup.ts'
import type { Dataset, Project, TableName } from '../lib/types'
import { LOTE2_TABLES, TABLES, cascadeRemove, completeDataset, emptyDataset } from './dataset.ts'
import { ROADMAP } from './roadmap/index.ts'
import { ROADMAP_IDS, linkPatch, roadmapIdOf } from './roadmap/link.ts'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
/** Made by the code of Lote 1 (commit a157f5c) from invented data: every table, every field. */
const text = read('./fixtures/lote1-backup.json')
const old = JSON.parse(text) as { version: number; data: Record<TableName, Record<string, unknown>[]> }
const place = (d: Dataset, rows: object) => completeDataset({ ...d, ...rows } as Partial<Dataset>)

test('the Lote 1 backup has the 44 tables of Lote 1 with every field', () => {
  assert.equal(Object.keys(old.data).length, 44)
  for (const t of BACKUP_TABLES.filter((x) => !LOTE2_TABLES.includes(x))) {
    assert.ok(old.data[t]?.length, t)
    const fields = TABLE_FIELDS[t].filter((f) => !(t === 'projects' && f === 'roadmap_id')).sort()
    for (const r of old.data[t]) assert.deepEqual(Object.keys(r).sort(), fields, t)
  }
})

for (const mode of ['missing', 'overwrite'] as const)
  test(`a Lote 1 backup imports into Lote 2 without losing a row or a field (${mode})`, () => {
    const parsed = parseBackup(text)
    assert.equal(parsed.skipped, 0)
    assert.deepEqual(parsed.data, old.data)
    const plan = planImport(emptyDataset(), parsed.data, mode)
    assert.deepEqual(plan.rows, old.data)
    // And out again: the same file, plus the two new tables, empty.
    const again = buildBackup(place(emptyDataset(), plan.rows)).data
    assert.deepEqual(again, { ...old.data, project_checklists: [], user_settings: [] })
  })

test('importing a Lote 1 backup over Lote 2 data leaves the new data alone', () => {
  const now = place(emptyDataset(), {
    ...structuredClone(old.data),
    projects: old.data.projects.map((p) => ({ ...p, roadmap_id: 'boxlab' })),
    user_settings: [{ id: 's', key: 'ph-bham-deck', value: '"x"', created_at: '' }],
  })
  const plan = planImport(now, parseBackup(text).data, 'overwrite')
  // The column isn't even in what is written, so the server keeps what it has.
  assert.ok(plan.rows.projects!.every((p) => !('roadmap_id' in p)))
  assert.equal(plan.rows.user_settings, undefined)
  assert.equal(plan.rows.project_checklists, undefined)
})

test('Lote 2 data goes out and back, and the version lets Lote 1 read the file too', () => {
  const p = { ...old.data.projects[0], roadmap_id: 'boxlab' }
  const extra = {
    projects: [p],
    project_checklists: [{ id: '00000000-0000-4000-8000-000000000001', project_id: p.id, sheet_id: 'kickoff', ticked: ['a/b'], created_at: '2027-01-02' }],
    user_settings: [{ id: '00000000-0000-4000-8000-000000000002', key: 'ph-win-rate:x', value: null, created_at: '2027-01-02' }],
  }
  const file = buildBackup(place(emptyDataset(), extra))
  assert.equal(file.version, 1)
  assert.equal(BACKUP_VERSION, 1)
  const rows = planImport(emptyDataset(), parseBackup(JSON.stringify(file)).data, 'missing').rows
  for (const t of ['projects', 'project_checklists', 'user_settings'] as const) assert.deepEqual(rows[t], extra[t], t)
})

test('another row for the same preference or checklist is not duplicated on import', () => {
  const mine = place(emptyDataset(), {
    user_settings: [{ id: 'a', key: 'ph-bham-deck', value: '1', created_at: '' }],
    project_checklists: [{ id: 'b', project_id: 'p', sheet_id: 's', ticked: [], created_at: '' }],
  })
  const plan = planImport(mine, { user_settings: [{ id: 'x', key: 'ph-bham-deck' }], project_checklists: [{ id: 'y', project_id: 'p', sheet_id: 's' }, { id: 'z', project_id: 'p', sheet_id: 't' }] }, 'overwrite')
  assert.deepEqual(plan.counts, [{ table: 'project_checklists', add: 1, update: 0, skip: 1 }, { table: 'user_settings', add: 0, update: 0, skip: 1 }])
})

test('a copy kept in the browser by Lote 1 opens with the new tables empty', () => {
  const d = completeDataset(structuredClone(old.data) as unknown as Partial<Dataset>)
  assert.deepEqual(d.user_settings, [])
  assert.deepEqual(d.project_checklists, [])
  for (const t of TABLES.filter((x) => !LOTE2_TABLES.includes(x))) assert.equal(d[t].length, old.data[t].length, t)
})

test('deleting a project takes its checklists, like the database', () => {
  const d = place(emptyDataset(), { projects: [{ id: 'p' }], project_checklists: [{ id: 'a', project_id: 'p' }, { id: 'b', project_id: 'q' }] })
  assert.deepEqual(cascadeRemove(d, 'projects', new Set(['p'])).project_checklists.map((c) => c.id), ['b'])
})

test('roadmap link: same titles as the roadmap, and never sent while the column is missing', () => {
  assert.deepEqual(ROADMAP_IDS, Object.fromEntries(ROADMAP.map((p) => [p.title, p.id])))
  const { title, id } = ROADMAP[3]
  const p = (o: Partial<Project>) => o as Project
  assert.equal(roadmapIdOf(p({ title })), id)
  assert.equal(roadmapIdOf(p({ title: 'Otro', roadmap_id: id })), id)
  assert.equal(roadmapIdOf(p({ title: 'Otro', roadmap_id: null })), null)
  assert.deepEqual(linkPatch(p({ title })), {})
  assert.deepEqual(linkPatch(p({ title, roadmap_id: null })), { roadmap_id: id })
  assert.deepEqual(linkPatch(p({ title, roadmap_id: id })), {})
  assert.deepEqual(linkPatch(p({ title: 'Otro', roadmap_id: null })), {})
})

// --------------------------------------------------------------------- SQL
const sql = (name: string) => read(`../../supabase/migrations/${name}.sql`)
const code = (s: string) => s.replace(/--.*$/gm, '')

test('the migration only adds, and can run twice', () => {
  const s = code(sql('lote2_1_migrar'))
  assert.doesNotMatch(s, /\b(drop|truncate|delete\s+from|update\s+public|alter\s+column|set\s+not\s+null)\b/i)
  for (const m of s.matchAll(/create (table|index)(.*)/gi)) assert.match(m[2], /^ if not exists/i)
  for (const m of s.matchAll(/add column(.*)/gi)) assert.match(m[1], /^ if not exists/i)
  assert.match(s, /^\s*begin;/)
  assert.match(s, /commit;\s*$/)
})

test('the way back deletes nothing and the check only reads', () => {
  assert.doesNotMatch(code(sql('lote2_2_deshacer')), /\b(drop|truncate|delete|insert|update)\b/i)
  assert.doesNotMatch(code(sql('lote2_0_verificar')), /\b(drop|truncate|delete|insert|update|alter|create)\b/i)
})

test('schema.sql carries the same block as the migration', () => {
  const block = (s: string) => s.match(/-- >>> lote2.*\n([\s\S]*?)-- <<< lote2/)?.[1]
  const a = block(sql('lote2_1_migrar'))
  assert.ok(a)
  assert.equal(block(read('../../supabase/schema.sql')), a)
})
