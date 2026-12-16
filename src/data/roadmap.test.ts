import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseSheet } from './cheatsheets/parse.ts'
import { LEVELS, PHASES, ROADMAP, SHEET_TITLES, projectRow, projectTasks } from './roadmap/index.ts'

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
