import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseSheet } from './cheatsheets/parse.ts'
import type { Project, ProjectTask } from '../lib/types.ts'
import { retiredProjects } from './roadmap/retired.ts'
import { isOriginalTicket, planSync, textHash } from './roadmap/sync.ts'
import { DOMAINS, LEVELS, PHASES, PORTFOLIO, REVIEW_LEVEL, REVIEW_PROJECTS, ROADMAP, SHEET_TITLES, projectRow, projectTasks } from './roadmap/index.ts'

const sections = (id: string) => parseSheet(readFileSync(new URL(`./cheatsheets/${id}.md`, import.meta.url), 'utf8')).map((s) => s.title)

test('roadmap: C refreshers first, then one portfolio project per language and level', () => {
  assert.equal(PORTFOLIO.length, 9)
  assert.deepEqual(ROADMAP.slice(0, REVIEW_PROJECTS.length), REVIEW_PROJECTS)
  assert.ok(REVIEW_PROJECTS.length >= 2 && REVIEW_PROJECTS.every((p) => p.language === 'C' && p.level === REVIEW_LEVEL && !p.cv && !p.template))
  assert.ok(REVIEW_PROJECTS.every((p) => projectRow(p).priority === 'high') && PORTFOLIO.every((p) => projectRow(p).priority === 'medium'))
  assert.equal(new Set(ROADMAP.map((p) => p.id)).size, ROADMAP.length)
  assert.equal(new Set(ROADMAP.map((p) => p.title)).size, ROADMAP.length)
  for (const language of ['Python', 'Java', 'C']) assert.deepEqual(PORTFOLIO.filter((p) => p.language === language).map((p) => p.level), [...LEVELS])
  for (const p of PORTFOLIO) assert.ok(p.cv && p.template, p.id)
  // All public; a few also go on the website and the CV, never a refresher.
  const showcase = ROADMAP.filter((p) => p.showcase)
  assert.ok(showcase.length >= 3 && showcase.length <= 6 && showcase.every((p) => PORTFOLIO.includes(p)))
  assert.deepEqual(new Set(showcase.map((p) => p.language)), new Set(['Python', 'Java', 'C']))
  const count = (d: string) => PORTFOLIO.filter((p) => p.domain === d).length
  assert.ok(count(DOMAINS[0]) > count(DOMAINS[1]) && count(DOMAINS[1]) > count(DOMAINS[2]) && count(DOMAINS[2]) > 0, 'priority of the domains')
})

for (const p of ROADMAP) {
  test(`roadmap ${p.id}: complete and within the limits of the database`, () => {
    const row = projectRow(p)
    assert.ok(p.patterns.length >= 2 && p.done.length >= 4)
    assert.ok(p.downloads?.length && p.downloads.every(([label, url]) => label && /^https:\/\/\S+$/.test(url) && row.notes.includes(url)), 'download links')
    assert.ok(!row.notes.includes('--private'))
    if (!p.showcase) assert.ok(!row.notes.includes('Para el CV'))
    assert.ok(p.approach.length >= 5 && p.glossary.length >= 6, 'the guide for a junior is too short')
    for (const text of [...p.approach, ...p.glossary.flat()]) assert.ok(!/`|\*\*/.test(text) && text.trim() === text && text.length > 0, `${p.id}: ${text}`)
    for (const phase of PHASES) assert.ok(p.tasks[phase].length >= 3, `${phase}: too few tasks`)
    for (const line of p.cv ?? []) assert.match(line, /\[.+\]|\d/, 'a line of the CV without a result')
    assert.ok(row.title.length <= 200)
    assert.equal(row.status, 'backlog')
    for (const text of [p.language, p.level, p.domain, p.template ?? 'git init', p.data, ...(p.showcase ? (p.cv ?? []) : []), '## Descargar los datos', 'público en GitHub', '--public', '## Arquitectura', '## Glosario', '## Cómo abordarlo, paso a paso', '## Patrones', '## Criterios de aceptación', '- [ ] ']) assert.ok(row.notes.includes(text), `missing ${text}`)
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

const boxlab = PORTFOLIO[0]
const withIds = (tasks: object[]) => tasks.map((t, i) => ({ ...t, id: `t${i}` }) as ProjectTask)
const created = (p = boxlab) => withIds(projectTasks(p, 'x'))
const row = projectRow(boxlab)

for (const p of ROADMAP) {
  test(`tickets ${p.id}: every block is filled in, and there is room for notes`, () => {
    const specs = PHASES.flatMap((f) => p.tasks[f])
    assert.equal(new Set(specs.map((t) => t.id)).size, specs.length, 'repeated identifier')
    for (const t of specs) {
      assert.ok(t.why.length > 80 && t.design.length >= 3 && t.check.length >= 2, t.id)
      assert.ok(t.gotchas.length >= 2 && t.gotchas.length <= 4, `${t.id}: ${t.gotchas.length} gotchas`)
      assert.ok(t.concepts.length >= 2 && t.steps.length >= 5 && t.stuck.length >= 2, `${t.id}: not enough guidance`)
      const texts = [t.title, t.why, ...t.design, ...t.concepts.flat(), ...t.steps, ...t.gotchas, ...t.check, ...t.stuck]
      // Tickets are plain text: C pointers (char **p) are allowed, Markdown code marks are not.
      for (const text of texts) assert.ok(!/`/.test(text) && text.trim() === text && text.length > 0, `${t.id}: ${text}`)
      // The step number is added when the ticket is written.
      for (const s of t.steps) assert.ok(!/^\d+[.)] /.test(s), `${t.id}: numbered step ${s}`)
    }
    for (const t of created(p)) assert.ok(t.description.length <= 12000, `${t.title}: ${t.description.length}`)
  })

  test(`sync ${p.id}: nothing to do right after creating it`, () => {
    const r = projectRow(p)
    assert.deepEqual(planSync(p, r, r, created(p)), { project: {}, tasks: [], edited: 0, missing: 0 })
  })
}

test('sync: an edited ticket is left alone, and notes below the line are kept', () => {
  const tasks = created()
  tasks[0] = { ...tasks[0], title: 'otro título' }
  tasks[1] = { ...tasks[1], description: tasks[1].description.replace('CONTEXTO', 'CONTEXTO mío') }
  tasks[2] = { ...tasks[2], description: `${tasks[2].description}\nmi nota` }
  const newer = { ...boxlab, tasks: { ...boxlab.tasks, setup: boxlab.tasks.setup.map((t) => ({ ...t, why: `${t.why} Más.` })) } }
  const plan = planSync(newer, row, row, tasks.slice(0, -1))
  assert.deepEqual([plan.edited, plan.missing, plan.tasks.map((t) => t.id)], [2, 1, ['t2']])
  assert.ok(plan.tasks[0].patch.description.includes('Más.') && plan.tasks[0].patch.description.endsWith('---\nmi nota'))
})

test('sync: the notes of the project are only replaced if nobody has edited them', () => {
  const p = { ...boxlab, previous: [textHash('antes')] }
  assert.deepEqual(planSync(p, { description: 'antes', notes: 'antes' }, row, created()).project, { description: row.description, notes: row.notes })
  const mine = planSync(p, { description: row.description, notes: 'antes y lo mío' }, row, created())
  assert.deepEqual([mine.project, mine.edited], [{}, 0])
  assert.equal(planSync(p, { description: 'antes', notes: 'lo mío' }, row, created()).edited, 1)
})

test('retired: only the projects of the first roadmap with nothing of the user can be removed at once', () => {
  const title = 'logscope: analizador de logs en la terminal'
  const mine = { id: 'a', title, status: 'backlog', progress: 0, repo_url: null, pinned_at: null, description: 'mía', notes: 'mías' } as Project
  assert.deepEqual(retiredProjects([mine, { ...mine, id: 'b', title: PORTFOLIO[0].title }], []), { untouched: [], started: [mine] })
  const [ticket] = created()
  assert.ok(isOriginalTicket(ticket))
  assert.ok(!isOriginalTicket({ ...ticket, description: `${ticket.description}\nmi nota` }))
  assert.ok(!isOriginalTicket({ ...ticket, title: 'otro' }))
})
