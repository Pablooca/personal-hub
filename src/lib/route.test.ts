import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { fullUrl, pageUrl, parseRoute, type Route } from './route.ts'

const r = (view: Route['view'], parts: string[] = [], ver: Route['ver'] = null): Route => ({ view, parts, ver })
const ID = '5b0c8c0e-5c0f-4d3a-9a55-0d8f6a2f1b11'

test('addresses in Spanish, with the card that is open', () => {
  assert.equal(fullUrl(r('projects', [ID])), `#/proyectos/${ID}`)
  assert.equal(fullUrl(r('pokemon', ['tcg', 'tournaments', ID])), `#/pokemon/tcg/torneos/${ID}`)
  assert.equal(fullUrl(r('tasks', [], { kind: 'task', id: ID })), `#/tareas?ver=tarea:${ID}`)
  assert.equal(pageUrl(r('tasks', [], { kind: 'task', id: ID })), '#/tareas')
})

test('every address is read back the same', () => {
  const all = [
    r('overview'), r('projects', ['new']), r('studies', ['program', ID, 'subjects']), r('studies', ['plan', ID]), r('languages', ['de', 'workshop']),
    r('pokemon', ['vgc', 'library'], { kind: 'team', id: ID }), r('pokemon', ['calculator']), r('birmingham', ['day2']), r('projects', ['a/b ñ?#%']), r('calendar', [], { kind: 'event', id: 'x&y:z' }),
    r('cheatsheets', ['docker', 'imagenes-y-capas']), r('cheatsheets', ['docker', 'plan']),
    ...readdirSync(new URL('../data/cheatsheets', import.meta.url)).filter((f) => f.endsWith('.md')).map((f) => r('cheatsheets', [f.slice(0, -3)])),
  ]
  for (const x of all) assert.deepEqual(parseRoute(fullUrl(x)), x, fullUrl(x))
})

test('what is not ours is not touched, and nonsense does not break', () => {
  for (const h of ['', '#', '#access_token=x&type=recovery', '#error=y', '#/otra', '#/constructor', '#/']) assert.equal(parseRoute(h), null, h)
  assert.deepEqual(parseRoute('#/proyectos/%E0%A4%A'), r('projects', ['%E0%A4%A']))
  assert.deepEqual(parseRoute('#/tareas?ver=nada:1'), r('tasks'))
})
