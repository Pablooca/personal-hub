import { test } from 'node:test'
import assert from 'node:assert/strict'
import { capacity, cascadeFirstPasses, dailyLimits, overdue, parseSyllabusIndex, passStep, replan, scheduleModule, splitByPages } from './planner.ts'
import type { StudyPlanItem } from './types.ts'

let n = 0
const item = (p: Partial<StudyPlanItem>): StudyPlanItem => ({
  id: `i${++n}`, plan_id: 'p', subject_id: null, topic_id: null, test_id: null, kind: 'study', date: '2026-12-01', end_date: null,
  title: `t${n}`, notes: '', is_done: false, origin: '', created_at: `2026-01-01T00:00:${String(n % 60).padStart(2, '0')}Z`, ...p,
})
const none = { classDays: new Set<string>() }

test('overdue: only unfinished, movable tasks before today', () => {
  const items = [
    item({ date: '2026-12-01' }),
    item({ date: '2026-12-01', is_done: true }),
    item({ date: '2026-12-01', kind: 'rest' }),
    item({ date: '2026-12-01', kind: 'goal', end_date: '2026-12-07' }),
    item({ date: '2026-12-03' }),
  ]
  assert.deepEqual(overdue(items, '2026-12-03').map((i) => i.title), [items[0].title])
})

test('capacity: class days are short, weekends long, buffers add room, full rest days almost none', () => {
  const info = { classDays: new Set(['2026-12-01']) }
  assert.equal(capacity('2026-12-01', [], info), 1.5) // Tuesday with class
  assert.equal(capacity('2026-12-02', [], info), 2.5) // Wednesday
  assert.equal(capacity('2026-12-05', [], info), 4.5) // Saturday
  assert.equal(capacity('2026-12-02', [item({ kind: 'buffer' })], info), 4.5)
  assert.equal(capacity('2026-12-25', [item({ kind: 'rest' })], info), 0.5)
  assert.equal(capacity('2026-12-06', [item({}), item({ kind: 'rest' })], info), 3.5)
})

test('replan: buffer days first, never past the last day, topic order kept', () => {
  const items = [
    item({ date: '2026-12-01', title: 'subrayado', topic_id: 'A' }),
    item({ date: '2026-12-01', title: 'vuelta', topic_id: 'A' }),
    item({ date: '2026-12-02', title: 'test', kind: 'test', topic_id: 'A' }),
    item({ date: '2026-12-04', kind: 'buffer', title: 'Colchón' }), // Friday
    item({ date: '2026-12-03' }), item({ date: '2026-12-03' }), // Thursday is already full
  ]
  const moves = replan(items, '2026-12-03', '2026-12-06', { classDays: new Set(['2026-12-03']) })
  assert.deepEqual(moves.map((m) => [m.title, m.from, m.to]), [
    ['subrayado', '2026-12-01', '2026-12-04'],
    ['vuelta', '2026-12-01', '2026-12-04'],
    ['test', '2026-12-02', '2026-12-04'],
  ])
  assert.ok(moves.every((m) => m.to <= '2026-12-06'))
  // A crowded week spreads the rest over the following days.
  const many = Array.from({ length: 12 }, () => item({ date: '2026-12-01' }))
  const spread = replan(many, '2026-12-02', '2026-12-08', none)
  assert.equal(new Set(spread.map((m) => m.to)).size > 3, true)
  assert.ok(spread.every((m) => m.to >= '2026-12-02' && m.to <= '2026-12-08'))
  assert.deepEqual(replan(many, '2026-12-10', '2026-12-08', none), [])
})

test('syllabus index: codes, names across lines, start pages and page counts', () => {
  const text = `MÁSTER UNIVERSITARIO
Índice de contenidos
UA1·T01 — Introducción a la Ciencia de Datos 5
UA1·T02 — Arquitectura en la Ciencia de Datos 13
UA3·T01 — Introducción a la inteligencia artificial y razona-
miento 63
UA3·T02 — Casos de uso de machine learning no supervisado55
Anexo·A1 — Guía para casos prácticos y formulario 151
3`
  const t = parseSyllabusIndex(text, 156)
  assert.deepEqual(t.map((x) => [x.code, x.name, x.page, x.pages]), [
    ['UA1·T01', 'Introducción a la Ciencia de Datos', 5, 8],
    ['UA1·T02', 'Arquitectura en la Ciencia de Datos', 13, 50],
    ['UA3·T01', 'Introducción a la inteligencia artificial y razonamiento', 63, null],
    ['UA3·T02', 'Casos de uso de machine learning no supervisado', 55, 96],
    ['Anexo·A1', 'Guía para casos prácticos y formulario', 151, 6],
  ])
  const temas = parseSyllabusIndex('Índice\nTema 1. Perceptrón ........ 4\nTema 2. Redes convolucionales ....... 18\n', 30)
  assert.deepEqual(temas.map((x) => [x.code, x.name, x.page, x.pages]), [
    ['Tema 1', 'Perceptrón', 4, 14],
    ['Tema 2', 'Redes convolucionales', 18, 13],
  ])
})

test('module schedule: every topic gets underlining, first pass, test and review in order, inside the plan', () => {
  const topics = ['T1', 'T2', 'T3', 'T4'].map((id, i) => ({ id, name: `UA1·T0${i + 1}`, pages: 10, tests: id === 'T1' ? [{ id: 'x1', name: 'T1 N1', level: 1 }, { id: 'x3', name: 'T1 N3', level: 3 }] : [] }))
  const classes = ['2027-01-11', '2027-01-12', '2027-01-14', '2027-01-18']
  const rows = scheduleModule({
    planId: 'p', subjectId: 's', label: 'DL', topics, classes, today: '2027-01-10', last: '2027-04-09',
    load: new Map(), info: { classDays: new Set(classes) },
  })
  for (const t of topics) {
    const mine = rows.filter((r) => r.topic_id === t.id)
    const sub = mine.find((r) => r.title.endsWith('subrayado (10 págs.)'))!
    const vuelta = mine.find((r) => r.title.endsWith('1ª vuelta'))!
    const rev = mine.find((r) => r.kind === 'review')!
    assert.ok(sub.date < vuelta.date && vuelta.date < rev.date, t.id)
    assert.ok(!classes.includes(vuelta.date), 'first pass on a day without class')
  }
  assert.equal(rows.find((r) => r.test_id === 'x1')!.date < rows.find((r) => r.test_id === 'x3')!.date, true)
  assert.equal(rows.filter((r) => r.kind === 'milestone').length, 1)
  assert.ok(rows.every((r) => r.origin === 'module' && r.date >= '2027-01-11'))
})

test('module: topics already taught are lined up, never 8 first passes on one day', () => {
  const topics = Array.from({ length: 8 }, (_, i) => ({ id: `t${i}`, name: `Tema ${i + 1}`, pages: 12, tests: [] }))
  // All their classes are past: before, every topic landed on the next two or three days.
  const classes = ['2026-11-03', '2026-11-10', '2026-11-17', '2026-11-24']
  const info = { classDays: new Set(['2026-12-15', '2026-12-17']) }
  const rows = scheduleModule({ planId: 'p', subjectId: 's', label: 'DL', topics, classes, today: '2026-12-14', last: '2027-01-20', load: new Map(), info })
  const per = new Map<string, number>()
  for (const r of rows.filter((r) => r.title.endsWith('1ª vuelta'))) per.set(r.date, (per.get(r.date) ?? 0) + 1)
  for (const [d, k] of per) assert.ok(k <= dailyLimits(d, info).vuelta, `${d}: ${k} first passes`)
  // In the order of the syllabus, and none on a class day.
  const firsts = topics.map((t) => rows.find((r) => r.topic_id === t.id && r.title.endsWith('1ª vuelta'))!.date)
  assert.deepEqual([...firsts].sort(), firsts)
  assert.ok(firsts.every((d) => !info.classDays.has(d)))
})

test('replan: overdue first passes are not piled on one day', () => {
  const late = Array.from({ length: 6 }, (_, k) => item({ date: '2026-12-01', title: `DL Tema ${k + 1} · 1ª vuelta` }))
  const moves = replan(late, '2026-12-07', '2026-12-31', none)
  const per = new Map<string, number>()
  for (const m of moves) per.set(m.to, (per.get(m.to) ?? 0) + 1)
  for (const [d, k] of per) assert.ok(k <= dailyLimits(d, none).vuelta, `${d}: ${k}`)
})

test('split by pages keeps the order and balances the groups', () => {
  const g = splitByPages([{ pages: 10 }, { pages: 10 }, { pages: 10 }, { pages: 30 }], 2)
  assert.deepEqual(g.map((x) => x.length), [3, 1])
})

test('limits: one first pass a day, also at the weekend; two topics gone over again', () => {
  assert.deepEqual(dailyLimits('2026-12-19', none), { vuelta: 1, sub: 3, later: 2 }) // Saturday
  assert.deepEqual(dailyLimits('2026-12-16', none), { vuelta: 1, sub: 2, later: 2 })
  assert.equal(dailyLimits('2026-12-16', { classDays: new Set(['2026-12-16']) }).vuelta, 0)
  assert.equal(passStep(item({ kind: 'review', title: 'Repaso espaciado: DL Tema 1' })), 'later')
  assert.equal(passStep(item({ title: 'DL · vuelta final: Tema 1 – Tema 3' })), 'later')
  assert.equal(passStep(item({ title: 'DL Tema 1 · 1ª vuelta' })), 'vuelta')
})

test('cascade: a first pass left undone pushes the next ones a day, with their tests', () => {
  const pass = (date: string, k: number) => item({ date, title: `DL Tema ${k} · 1ª vuelta`, topic_id: `T${k}` })
  const items = [
    pass('2026-12-15', 1), // not done yesterday
    pass('2026-12-16', 2), pass('2026-12-17', 3), pass('2026-12-19', 4),
    item({ date: '2026-12-18', kind: 'test', title: 'Test T3', topic_id: 'T3' }),
    item({ date: '2026-12-24', kind: 'review', title: 'Repaso espaciado: DL Tema 3', topic_id: 'T3' }),
  ]
  const moves = cascadeFirstPasses(items, '2026-12-16', '2027-01-31', none).moves
  const to = new Map(moves.map((m) => [m.title, m.to]))
  assert.equal(to.get('DL Tema 1 · 1ª vuelta'), '2026-12-16')
  assert.equal(to.get('DL Tema 2 · 1ª vuelta'), '2026-12-17')
  assert.equal(to.get('DL Tema 3 · 1ª vuelta'), '2026-12-18')
  assert.equal(to.has('DL Tema 4 · 1ª vuelta'), false) // the 19th was free already
  assert.equal(to.get('Test T3'), '2026-12-19')
  assert.equal(to.get('Repaso espaciado: DL Tema 3'), '2026-12-25')
  // One per day from today on, whatever was there.
  const after = items.map((i) => ({ ...i, date: to.get(i.title) ?? i.date })).filter((i) => i.title.includes('1ª vuelta'))
  assert.equal(new Set(after.map((i) => i.date)).size, after.length)
  // replan does the same, and nothing to do with no late first pass.
  assert.deepEqual(replan(items, '2026-12-16', '2027-01-31', none).filter((m) => m.title.includes('1ª vuelta')).map((m) => m.to), ['2026-12-16', '2026-12-17', '2026-12-18'])
  assert.deepEqual(cascadeFirstPasses(items.slice(1), '2026-12-16', '2027-01-31', none).moves, [])
})

test('module: from the second pass on, reviews are a test plus going over the mistakes', () => {
  const topics = [{ id: 't1', name: 'Tema 1', pages: 10, tests: [{ id: 'x1', name: 'UA1·T01 · Nivel 1', level: 1 }] }]
  const info = { classDays: new Set<string>() }
  const rows = scheduleModule({ planId: 'p', subjectId: 's', label: 'DL', topics, classes: ['2026-12-14'], today: '2026-12-14', last: '2027-01-20', load: new Map(), info })
  const first = rows.find((r) => r.title.endsWith('1ª vuelta'))!
  assert.match(first.notes, /explica cada apartado sin mirar/)
  const review = rows.find((r) => r.kind === 'review')!
  assert.match(review.title, /^Test \+ repaso de fallos/)
  assert.match(review.notes, /lista de fallos/)
  assert.equal(passStep(review), 'later')
  assert.match(rows.find((r) => r.kind === 'test')!.notes, /lista de fallos/)
  assert.equal(rows.find((r) => r.kind === 'test')!.title, 'DL · Test UA1·T01 · Nivel 1')
})

test('module: a topic without tests gets no made-up autotest', () => {
  const topics = [{ id: 't1', name: 'Tema 1', pages: 10, tests: [] }]
  const rows = scheduleModule({ planId: 'p', subjectId: 's', label: 'DL', topics, classes: ['2026-12-14'], today: '2026-12-14', last: '2027-01-20', load: new Map(), info: { classDays: new Set<string>() } })
  assert.equal(rows.filter((r) => r.kind === 'test').length, 0)
})
