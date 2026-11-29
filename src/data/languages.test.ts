import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EXERCISE_KINDS, LEVELS, normalize, type Course } from '../lib/languages.ts'
import { GERMAN } from './languages/german.ts'
import { FRENCH } from './languages/french.ts'
import { ITALIAN } from './languages/italian.ts'

const COURSES: Course[] = [GERMAN, FRENCH, ITALIAN]

for (const c of COURSES) {
  test(`${c.name}: 10 chapters, every level A1–C1 in each one`, () => {
    assert.equal(c.chapters.length, 10)
    c.chapters.forEach((ch, i) => {
      assert.equal(ch.code, `Cap${String(i + 1).padStart(2, '0')}`)
      for (const lv of LEVELS) assert.ok(ch.sections.some((s) => s.level === lv), `${ch.code} has no ${lv}`)
    })
  })

  test(`${c.name}: every section is a complete sheet`, () => {
    for (const ch of c.chapters)
      for (const s of ch.sections) {
        const where = `${ch.code} ${s.part} ${s.title}`
        assert.ok(s.intro.length > 20, where)
        assert.ok(s.rules.length >= 2, `${where}: rules`)
        assert.ok(s.tables.length >= 1 && s.tables.every((t) => t.rows.length >= 1), `${where}: tables`)
        for (const t of s.tables) for (const r of t.rows) assert.ok(r.length <= t.head.length && r.length >= t.head.length - 1, `${where}: table «${t.title}» row [${r.join(' | ')}] vs ${t.head.length} headings`)
        assert.ok(s.examples.length >= 2 && s.examples.every(([a, b]) => a && b), `${where}: examples`)
        assert.ok(s.traps.length >= 1, `${where}: traps`)
      }
  })

  test(`${c.name}: decks of 20–25 complete cards`, () => {
    for (const ch of c.chapters) {
      assert.ok(ch.decks.length >= 1, ch.code)
      for (const d of ch.decks) {
        assert.ok(d.entries.length >= 20 && d.entries.length <= 25, `${ch.code} ${d.code}: ${d.entries.length}`)
        for (const v of d.entries) assert.ok(v.term && v.form && v.es && v.example, `${ch.code} ${d.code}: ${v.term}`)
      }
    }
  })

  test(`${c.name}: writings with points and structures`, () => {
    for (const ch of c.chapters) {
      assert.ok(ch.writings.length >= 2, ch.code)
      for (const w of ch.writings) assert.ok(w.prompt && w.points.length >= 2 && w.structures.length >= 2 && w.words[0] < w.words[1], `${ch.code} ${w.title}`)
    }
  })

  test(`${c.name}: exercises are well formed and cover every level`, () => {
    for (const ch of c.chapters) {
      assert.ok(ch.exercises.length >= 10, `${ch.code}: ${ch.exercises.length}`)
      for (const lv of LEVELS) assert.ok(ch.exercises.some((e) => e.level === lv), `${ch.code}: no exercise for ${lv}`)
      for (const e of ch.exercises) {
        assert.ok(EXERCISE_KINDS.includes(e.kind), `${e.id}: kind ${e.kind}`)
        assert.ok(LEVELS.includes(e.level), `${e.id}: level ${e.level}`)
        assert.ok(e.prompt && e.answers.length && e.explanation, `${e.id}: incomplete`)
        if (e.kind === 'cloze') assert.ok(e.prompt.includes('___'), `${e.id}: cloze without gap`)
        if (e.kind === 'choice') assert.ok(e.options && e.options.some((o) => normalize(o) === normalize(e.answers[0])), `${e.id}: answer not among options`)
      }
    }
  })
}
