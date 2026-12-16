import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseSheet } from './cheatsheets/parse.ts'
import type { ProjectTask } from '../lib/types.ts'
import { newTask } from '../lib/tasks.ts'
import { LEGACY } from './roadmap/legacy.ts'
import { plain, planSync, textHash } from './roadmap/sync.ts'
import { LEVELS, PHASES, PHASE_LABELS, ROADMAP, SHEET_TITLES, projectRow, projectTasks } from './roadmap/index.ts'

const sections = (id: string) => parseSheet(readFileSync(new URL(`./cheatsheets/${id}.md`, import.meta.url), 'utf8')).map((s) => s.title)

test('roadmap: one project per language and level', () => {
  assert.equal(ROADMAP.length, 9)
  assert.equal(new Set(ROADMAP.map((p) => p.id)).size, 9)
  assert.equal(new Set(ROADMAP.map((p) => p.title)).size, 9)
  for (const language of ['Python', 'Java', 'C']) assert.deepEqual(ROADMAP.filter((p) => p.language === language).map((p) => p.level), [...LEVELS])
})

for (const p of ROADMAP) {
  test(`roadmap ${p.id}: complete and within the limits of the database`, () => {
    assert.ok(p.patterns.length >= 2 && p.done.length >= 4)
    for (const phase of PHASES) assert.ok(p.tasks[phase].length >= 3, `${phase}: too few tasks`)
    const row = projectRow(p)
    assert.ok(row.title.length <= 200)
    assert.equal(row.status, 'backlog')
    for (const text of [p.language, p.level, p.template, '## Arquitectura', '## Patrones', '## Criterios de aceptación', '- [ ] ']) assert.ok(row.notes.includes(text), `missing ${text}`)
    const tasks = projectTasks(p, 'x')
    assert.equal(new Set(tasks.map((t) => t.title)).size, tasks.length, 'repeated task')
    for (const t of tasks) assert.ok(t.title.length <= 300 && t.project_id === 'x' && !t.is_done)
  })

  test(`roadmap ${p.id}: the sections of the hub it points to exist`, () => {
    for (const [sheet, section] of p.hub) {
      const meta = readFileSync(new URL(`./cheatsheets/${sheet}.ts`, import.meta.url), 'utf8')
      assert.equal(SHEET_TITLES[sheet], (/ title: '(.+)'/.exec(meta) ?? / name: '(.+)'/.exec(meta))?.[1])
      assert.ok(sections(sheet).includes(section), `${sheet}: «${section}»`)
    }
  })
}

const logscope = ROADMAP[0]
const withIds = (tasks: object[]) => tasks.map((t, i) => ({ ...t, id: `t${i}` }) as ProjectTask)
const created = (p = logscope) => withIds(projectTasks(p, 'x'))
/** As they were created before the tickets. */
const legacy = (p = logscope) =>
  withIds(PHASES.flatMap((f) => p.tasks[f].map((t) => {
    const [title, detail] = LEGACY[`${p.id}/${t.id}`]
    return newTask(plain(`${PHASE_LABELS[f]}: ${title}`), { projectId: 'x' }, 'todo', null, { description: plain(detail ?? '') })
  })))
const row = projectRow(logscope)
const apply = (tasks: ProjectTask[]) => {
  const { tasks: changes } = planSync(logscope, row, row, tasks)
  return tasks.map((t) => ({ ...t, ...changes.find((c) => c.id === t.id)?.patch }))
}

for (const p of ROADMAP) {
  test(`tickets ${p.id}: every block is filled in, and there is room for notes`, () => {
    const specs = PHASES.flatMap((f) => p.tasks[f])
    assert.equal(new Set(specs.map((t) => t.id)).size, specs.length, 'repeated identifier')
    for (const t of specs) {
      assert.ok(t.why.length > 80 && t.design.length >= 3 && t.check.length >= 2, t.id)
      assert.ok(t.gotchas.length >= 2 && t.gotchas.length <= 4, `${t.id}: ${t.gotchas.length} gotchas`)
      for (const text of [t.title, t.why, ...t.design, ...t.gotchas, ...t.check]) assert.ok(!/`|\*\*/.test(text) && text.trim() === text, `${t.id}: ${text}`)
    }
    for (const t of created(p)) assert.ok(t.description.length <= 4000, `${t.title}: ${t.description.length}`)
  })

  test(`sync ${p.id}: every task from before the tickets is recognised, once`, () => {
    const r = projectRow(p)
    const tasks = legacy(p)
    const plan = planSync(p, r, r, tasks)
    assert.deepEqual([plan.tasks.length, plan.edited, plan.missing], [tasks.length, 0, 0])
    assert.equal(new Set(plan.tasks.map((t) => t.id)).size, tasks.length)
    const after = tasks.map((t) => ({ ...t, ...plan.tasks.find((c) => c.id === t.id)!.patch }))
    assert.deepEqual(after.map((t) => [t.title, t.description]), created(p).map((t) => [t.title, t.description]))
    assert.deepEqual(planSync(p, r, r, after), { project: {}, tasks: [], edited: 0, missing: 0 })
  })
}

test('sync: tasks from before the tickets are updated, with their state', () => {
  const tasks = legacy()
  tasks[0] = { ...tasks[0], status: 'done', is_done: true, due_date: '2026-12-20' }
  tasks[1] = { ...tasks[1], description: 'mi nota' }
  const after = apply(tasks)
  assert.equal(after.length, 15)
  assert.deepEqual(after.map((t) => t.title), created().map((t) => t.title))
  assert.deepEqual([after[0].status, after[0].is_done, after[0].due_date, after[0].id], ['done', true, '2026-12-20', 't0'])
  assert.equal(after[0].description, created()[0].description)
  assert.ok(after[1].description.endsWith('---\n\nmi nota'))
  assert.deepEqual(planSync(logscope, row, row, after), { project: {}, tasks: [], edited: 0, missing: 0 }, 'a second time changes nothing')
})

test('sync: an edited ticket is left alone, and notes below the line are kept', () => {
  const tasks = created()
  tasks[0] = { ...tasks[0], title: 'otro título' }
  tasks[1] = { ...tasks[1], description: tasks[1].description.replace('CONTEXTO', 'CONTEXTO mío') }
  tasks[2] = { ...tasks[2], description: `${tasks[2].description}\nmi nota` }
  const newer = { ...logscope, tasks: { ...logscope.tasks, setup: logscope.tasks.setup.map((t) => ({ ...t, why: `${t.why} Más.` })) } }
  const plan = planSync(newer, row, row, tasks.slice(0, 14))
  assert.deepEqual([plan.edited, plan.missing, plan.tasks.map((t) => t.id)], [2, 1, ['t2']])
  assert.ok(plan.tasks[0].patch.description.includes('Más.') && plan.tasks[0].patch.description.endsWith('---\nmi nota'))
})

test('sync: the notes of the project are only replaced if nobody has edited them', () => {
  const p = { ...logscope, previous: [textHash('antes')] }
  assert.deepEqual(planSync(p, { description: 'antes', notes: 'antes' }, row, created()).project, { description: row.description, notes: row.notes })
  const mine = planSync(p, { description: row.description, notes: 'antes y lo mío' }, row, created())
  assert.deepEqual([mine.project, mine.edited], [{}, 0])
  assert.equal(planSync(p, { description: 'antes', notes: 'lo mío' }, row, created()).edited, 1)
})
