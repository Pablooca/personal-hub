import { test } from 'node:test'
import assert from 'node:assert/strict'
import { families, familyOf, nextVersion, rootOf } from './family.ts'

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
