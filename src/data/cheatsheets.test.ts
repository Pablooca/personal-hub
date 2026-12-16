import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CHEATSHEETS, CHEAT_LEVELS } from './cheatsheets/index.ts'

test('cheat sheets: the seven languages, once each', () => {
  assert.deepEqual(CHEATSHEETS.map((s) => s.id).sort(), ['bash', 'c', 'cuda', 'cython', 'java', 'python', 'sql'])
})

for (const sheet of CHEATSHEETS) {
  test(`${sheet.name}: every level is complete, without duplicates`, () => {
    assert.ok(sheet.version && sheet.docs.startsWith('https://'))
    for (const level of CHEAT_LEVELS) assert.ok(sheet.levels[level].length >= 4, `${level}: too few snippets`)
    const all = CHEAT_LEVELS.flatMap((l) => sheet.levels[l])
    for (const s of all) assert.ok(s.title.trim() && s.code.trim(), s.title)
    assert.equal(new Set(all.map((s) => s.title)).size, all.length, 'repeated title')
  })
}
