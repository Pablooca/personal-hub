import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseSheet } from '../data/cheatsheets/parse.ts'
import type { CheatSheet } from '../data/cheatsheets/types.ts'
import { searchSheets, sheetById, sheetEntries } from './sheetSearch.ts'

const sheet = (id: string, name: string, source: string, title?: string): CheatSheet => ({ id, name, title, pillar: 'reference', refs: [], source })
const entries = sheetEntries([
  sheet('docker', 'Docker', '## Volúmenes y redes\nPersisten datos.\n\n## Compose\n```yaml\nservices: {}\n```'),
  sheet('recipes-python', 'Python', '## Contenedor\n- Con docker y volumenes\n\n| A | B |\n|---|---|\n| uv | pip |', 'Recetas de Python'),
], parseSheet)

test('finds sections by title and by content, and says the sheet', () => {
  assert.deepEqual(searchSheets(entries, 'volumenes').map((h) => [h.title, h.detail, h.target.id]), [
    ['Volúmenes y redes', 'Docker', 'docker/volumenes-y-redes'],
    ['Contenedor', 'Recetas de Python', 'recipes-python/contenedor'],
  ])
  assert.deepEqual(searchSheets(entries, 'services').map((h) => h.target.id), ['docker/compose'])
  assert.deepEqual(searchSheets(entries, 'pip').map((h) => h.target.id), ['recipes-python/contenedor'])
  assert.deepEqual(searchSheets(entries, 'nada de esto'), [])
})

test('the sheet itself wins, then its sections, then who mentions it', () => {
  assert.deepEqual(searchSheets(entries, 'docker').map((h) => h.target.id), ['docker', 'docker/volumenes-y-redes', 'docker/compose', 'recipes-python/contenedor'])
  assert.equal(searchSheets(entries, 'docker', 2).length, 2)
})

test('by id; one that is gone gives nothing', () => {
  assert.equal(sheetById(entries, 'docker/compose')?.title, 'Compose')
  assert.equal(sheetById(entries, 'docker/otra'), undefined)
})
