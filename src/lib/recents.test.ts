import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Target } from './agenda.ts'
import { parseRecents, withRecent } from './recents.ts'

test('whatever is not a list of targets is ignored', () => {
  for (const raw of [null, '', '{', 'null', '{"a":1}', '"x"', '[1,null,{"kind":"task"},{"kind":2,"id":"a"}]']) assert.deepEqual(parseRecents(raw), [], String(raw))
  assert.deepEqual(parseRecents('[null,{"kind":"task","id":"a"}]'), [{ kind: 'task', id: 'a' }])
})

test('the last one first, once, and not without end', () => {
  let list: Target[] = []
  for (let i = 0; i < 20; i++) list = withRecent(list, { kind: 'task', id: String(i) })
  assert.equal(list.length, 12)
  list = withRecent(list, { kind: 'task', id: '15' })
  assert.deepEqual(list.slice(0, 2).map((t) => t.id), ['15', '19'])
  assert.equal(list.length, 12)
})
