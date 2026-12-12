import { test } from 'node:test'
import assert from 'node:assert/strict'
import { descendants, families, familyOf, nextVersion, renumber, rootOf } from './family.ts'

const d = (id: string, parent_id: string | null, version: number | null) => ({ id, parent_id, version, created_at: `2026-12-0${id.length}` })
const decks = [d('a', null, 1), d('b', 'a', 2), d('c', 'b', 3), d('x', null, null), d('y', 'y', null)]

test('family tree: root, members in order, next version, cycles cut', () => {
  assert.equal(rootOf(decks, 'c')!.id, 'a')
  assert.deepEqual(familyOf(decks, 'b').map((x) => x.id), ['a', 'b', 'c'])
  assert.equal(nextVersion(decks, 'b'), 4)
  assert.equal(nextVersion(decks, 'x'), 2)
  assert.equal(rootOf(decks, 'y')!.id, 'y')
  assert.equal(families(decks).length, 3)
})

test('renumber numbers each family from its original and blocks loops', () => {
  const decks = [
    { id: 'a', created_at: '2026-11-01' },
    { id: 'b', created_at: '2026-11-05' },
    { id: 'c', created_at: '2026-11-03' },
    { id: 'z', created_at: '2026-11-02' },
  ]
  const r = renumber(decks, new Map([['b', 'c'], ['c', 'a']]))
  assert.deepEqual(r.get('a'), { parent_id: null, version: 1 })
  assert.deepEqual(r.get('c'), { parent_id: 'a', version: 2 })
  assert.deepEqual(r.get('b'), { parent_id: 'c', version: 3 })
  assert.deepEqual(r.get('z'), { parent_id: null, version: null })
  assert.deepEqual([...descendants(new Map([['b', 'c'], ['c', 'a']]), 'a')].sort(), ['a', 'b', 'c'])
  const loop = renumber(decks, new Map([['a', 'b'], ['b', 'a']]))
  assert.deepEqual(loop.get('a'), { parent_id: null, version: null })
})
