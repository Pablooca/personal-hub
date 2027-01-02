import { test } from 'node:test'
import assert from 'node:assert/strict'
import { appendNote, searchActions } from './capture.ts'

const kinds = (q: string) => searchActions(q).map((a) => a.kind)

test('actions: by title, without accents, by synonym and in any order', () => {
  assert.deepEqual(kinds('nuevo gasto'), ['expense'])
  assert.deepEqual(kinds('NUEVA reunion'), ['event'])
  assert.deepEqual(kinds('añadir partida'), ['match'])
  assert.deepEqual(kinds('compra'), ['expense'])
  assert.deepEqual(kinds('tarea crear'), ['task'])
  assert.deepEqual(kinds('nota'), ['note'])
  assert.deepEqual(kinds('asto'), [])
  assert.deepEqual(kinds('gasto luz'), [])
  assert.deepEqual(kinds(' '), [])
  assert.equal(searchActions('nueva nota')[0].score, 40)
})

test('a note goes at the end and what was written stays the same', () => {
  const date = '2 ene 2027'
  assert.equal(appendNote('', ' Hola ', date), '## Notas rápidas\n- 2 ene 2027: Hola')
  for (const before of ['Stack: Python', 'Stack: Python\n\n', '## Datos\n- https://a.es\n']) {
    const one = appendNote(before, 'Una', date)
    assert.ok(one.startsWith(before))
    assert.match(one.slice(before.length), /^\n+## Notas rápidas\n- 2 ene 2027: Una$/)
    assert.equal(appendNote(one, 'Dos\ncon dos líneas', date), `${one}\n- 2 ene 2027: Dos\ncon dos líneas`)
  }
  // Something was written below the heading's section: a new one, at the end.
  const after = appendNote(appendNote('', 'Una', date) + '\n## Otra\nx', 'Dos', date)
  assert.ok(after.endsWith('## Otra\nx\n\n## Notas rápidas\n- 2 ene 2027: Dos'))
})
