import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { parseSheet } from '../data/cheatsheets/parse.ts'
import { ROADMAP, projectRow } from '../data/roadmap/index.ts'
import { CHECKLISTS, SHEET_TITLES, checkIds, citedSheets, isHttps, isSoftware, matchedSheets, sheetTarget } from './projectSheets.ts'

const dir = new URL('../data/cheatsheets/', import.meta.url)
const read = (f: string) => readFileSync(new URL(f, dir), 'utf8')
const ids = readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3))

test('the titles and the checklists are those of the sheets', () => {
  const real = Object.fromEntries(ids.map((id) => [id, (/ title: '(.+)'/.exec(read(`${id}.ts`)) ?? / name: '(.+)'/.exec(read(`${id}.ts`)))![1]]))
  assert.deepEqual(SHEET_TITLES, real)
  assert.deepEqual([...CHECKLISTS].sort(), ids.filter((id) => read(`${id}.ts`).includes("pillar: 'checklists'")).sort())
  for (const id of CHECKLISTS) {
    const items = checkIds(parseSheet(read(`${id}.md`)))
    assert.ok(items.length > 0 && new Set(items).size === items.length, id)
  }
})

test('a roadmap project gives the sections it cites, and each one exists in its sheet', () => {
  for (const p of ROADMAP) {
    const refs = citedSheets(projectRow(p).notes)
    assert.deepEqual(refs.map((r) => [r.sheet, r.section]), p.hub, p.id)
    for (const r of refs) assert.ok(parseSheet(read(`${r.sheet}.md`)).some((s) => `${r.sheet}/${s.id}` === sheetTarget(r)), sheetTarget(r))
  }
})

const p = (x: Partial<Record<'title' | 'description' | 'notes', string>>) => ({ title: '', description: '', notes: '', ...x })
const sheets = (x: Parameters<typeof p>[0]) => matchedSheets(p(x)).map((r) => r.sheet)

test('other projects: the technologies they name, as whole words', () => {
  assert.deepEqual(sheets({ title: 'API de notas', description: 'Backend · FastAPI · Docker\nCon PostgreSQL.' }), ['python', 'sql', 'docker'])
  assert.deepEqual(sheets({ notes: 'Stack: C23, CMake' }), ['c', 'build'])
  assert.deepEqual(sheets({ description: 'JavaScript y vitamina C en el shellac' }), [])
  // The prose of the notes names many tools in passing.
  assert.deepEqual(sheets({ notes: '## Diario\nHoy no he usado Docker' }), [])
  assert.deepEqual(citedSheets('## Ideas\n- Docker > Imágenes'), [])
})

test('checklists only for software, links only to https', () => {
  assert.equal(isSoftware({ repo_url: null, area: 'personal' }, []), false)
  assert.equal(isSoftware({ repo_url: 'https://x.y/z', area: 'personal' }, []), true)
  assert.deepEqual(['https://github.com/a/b', 'http://github.com/a/b', 'javascript:alert(1)', 'https:///x', null, ''].map(isHttps), [true, false, false, false, false, false])
})
