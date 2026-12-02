import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildExam, courseProgress, deckKey, gradeExam, isCorrect, languageStatus, quizletText, sectionKey, type LessonState } from './languages.ts'
import { GERMAN } from '../data/languages/german.ts'
import { FRENCH } from '../data/languages/french.ts'

const none = (): LessonState => ({ grammar: false, vocab: false })

test('phases: German alone first, manual overrides win', () => {
  assert.deepEqual(languageStatus(1, {}), { de: 'active', fr: 'waiting', it: 'waiting' })
  assert.deepEqual(languageStatus(3, { de: 'active' }), { de: 'active', fr: 'active', it: 'active' })
})

test('progress by level A1–C1', () => {
  const studied = new Set([sectionKey('de', 'Cap01', 'A2'), sectionKey('de', 'Cap02', 'A2')])
  const p = courseProgress(GERMAN, (k) => ({ grammar: studied.has(k), vocab: k === deckKey('de', 'Cap01', 'D1') }), [{ unit: 'de-Cap01-A2', grade: 8 }, { unit: 'de-Cap02-B1', grade: 6 }])
  assert.equal(p.levels.length, 5)
  assert.ok(p.levels.find((l) => l.level === 'A2')!.done === 2)
  assert.equal(p.decksDone, 1)
  assert.equal(p.average, 7)
  assert.equal(p.reached, 'A2')
})

test('exam: config is respected and grading is lenient', () => {
  const ctx = { studied: new Set<string>(), quizlet: new Set<string>(), extra: new Map(), failures: new Map() }
  const qs = buildExam(GERMAN, { chapters: ['Cap05'], levels: ['B1'], focus: 'grammar', length: 5, smart: false }, ctx, 42)
  assert.equal(qs.length, 5)
  assert.ok(qs.every((q) => q.chapter === 'Cap05' && q.level === 'B1'))
  const vocab = buildExam(GERMAN, { chapters: ['Cap01'], levels: ['A1'], focus: 'vocab', length: 10, smart: false }, ctx, 7)
  assert.equal(vocab.length, 10)
  assert.ok(vocab.every((q) => q.kind === 'vocab' || q.kind === 'vocabChoice'))
  const q = qs[0]
  const r = gradeExam(qs, { [q.id]: `  ${q.answers[0].toUpperCase()}. ` })
  assert.equal(r.correct, 1)
  assert.equal(r.score, 2)
  assert.equal(r.failures.length, 4)
  assert.ok(isCorrect({ ...q, answers: ["Ce l'ho fatta!"] }, 'ce l’ho fatta'))
})

test('smart exam: failed questions come back', () => {
  const base = buildExam(GERMAN, { chapters: ['Cap09'], levels: ['A2', 'B1'], focus: 'grammar', length: 30, smart: false }, { studied: new Set(), quizlet: new Set(), extra: new Map(), failures: new Map() }, 1)
  const failed = base[0].id
  const ctx = { studied: new Set([sectionKey('de', 'Cap09', 'B1')]), quizlet: new Set<string>(), extra: new Map(), failures: new Map([[failed, 5]]) }
  let hits = 0
  for (let seed = 1; seed <= 20; seed++) if (buildExam(GERMAN, { chapters: [], levels: [], focus: 'grammar', length: 5, smart: true }, ctx, seed).some((q) => q.id === failed)) hits++
  assert.ok(hits >= 10, `failed question appeared ${hits}/20 times`)
})

test('Quizlet export: term TAB definition, one card per line', () => {
  const text = quizletText([{ term: 'der Bahnhof', form: 'die Bahnhöfe', es: 'la estación', example: 'Wir treffen uns am Bahnhof.' }])
  assert.equal(text, 'der Bahnhof (die Bahnhöfe)\tla estación — Wir treffen uns am Bahnhof.')
})
