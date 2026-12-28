import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileKey, testOfItem, mergeSolutions, nameKey, parseTest, pdfLines, planImport, sameTest, scoreAnswers, withOpenPart, type PdfItem, type PdfPage } from './testImport.ts'

/** A page from [x, text] rows, top to bottom (14 pt apart); a row may hold several [x, text] pieces. */
function page(rows: ([number, string] | [number, string][])[], width = 595): PdfPage {
  const items: PdfItem[] = []
  rows.forEach((r, k) => {
    const pieces = (Array.isArray(r[0]) ? r : [r]) as [number, string][]
    for (const [x, str] of pieces) items.push({ str, x, y: 800 - k * 14, w: str.length * 5 })
  })
  return { width, items }
}

test('single column: questions, options, wrapped lines and the solutions list', () => {
  const p1 = page([
    [[55, 'T01 · Tema de prueba'], [480, 'Nivel Básico']],
    [55, 'Una sola respuesta correcta.'],
    [55, '1. ¿Qué organización usó el término en una confe-'],
    [55, 'rencia en Japón?'],
    [80, '⃝ a) IEEE'],
    [80, '⃝ b) IFCS'],
    [80, '⃝ c) ISO'],
    [80, '⃝ d) ACM que además'],
    [90, 'ocupa dos líneas'],
    [295, '1'],
  ])
  const p2 = page([
    [[55, 'T01 · Tema de prueba'], [480, 'Nivel Básico']],
    [55, '2. ¿Cuánto es 2 + 2?'],
    [80, '⃝ a) 3'],
    [80, '⃝ b) 4'],
    [55, 'Soluciones'],
    [55, '1. b) (Pág. 5) Conferencia de 1996.'],
    [55, '2. b) (Pág. 1) Suma'],
    [55, 'sencilla.'],
    [295, '2'],
  ])
  const t = parseTest(pdfLines([p1, p2]))
  assert.equal(t.questions.length, 2)
  assert.equal(t.questions[0].prompt, '¿Qué organización usó el término en una conferencia en Japón?')
  assert.deepEqual(t.questions[0].options, ['IEEE', 'IFCS', 'ISO', 'ACM que además ocupa dos líneas'])
  assert.equal(t.questions[0].correct, 1)
  assert.equal(t.questions[1].explanation, '(Pág. 1) Suma sencilla.')
  assert.deepEqual(t.questions[1].options, ['3', '4'])
  assert.equal(t.solved, 2)
})

test('two columns: left column first, header and part B apart; answers from a separate file', () => {
  const statement = page([
    [62, 'Simulacro 1 · Nivel: Fácil'],
    [[62, 'Parte A. Test'], [152, '3 preguntas · una sola correcta']],
    [[62, '1.'], [79, '¿Primera?'], [315, '3.'], [330, '¿Tercera, que sigue']],
    [[79, 'A) Uno'], [330, 'en otra línea?']],
    [[79, 'B) Dos'], [330, 'A) Sí']],
    [[62, '2.'], [79, '¿Segunda?'], [330, 'B) No']],
    [[79, 'A) Tres'], [330, 'C) Quizá']],
    [[79, 'B) Cuatro'], [330, 'D) Nunca']],
    [62, 'Parte B. Desarrollo'],
    [62, 'B1. (2 p.) Explica algo largo que no cabe en'],
    [62, 'una sola línea.'],
  ])
  const solutions = page([
    [72, 'Soluciones'],
    [62, 'Parte A. Plantilla'],
    [[62, '1.'], [80, 'B Dos. Porque sí.'], [315, '3.'], [335, 'A Sí. Claro.']],
    [[62, '2.'], [80, 'A Tres.'], [335, '[UA1 T01]']],
    [[315, '4.'], [335, 'C Otra.']],
    [[315, '5.'], [335, 'D Otra.']],
    [[315, '6.'], [335, 'A Otra.']],
    [62, 'Parte B. Soluciones y puntuación'],
    [62, 'B1. (2 p.) Explica algo largo que no cabe en una sola'],
    [62, 'línea. La solución (1) y más (1).'],
  ])
  const t = mergeSolutions(parseTest(pdfLines([statement])), parseTest(pdfLines([solutions])))
  const [q1, q2, q3, b1] = t.questions
  assert.equal(q3.prompt, '¿Tercera, que sigue en otra línea?')
  assert.deepEqual(q3.options, ['Sí', 'No', 'Quizá', 'Nunca'])
  assert.deepEqual([q1.correct, q2.correct, q3.correct], [1, 0, 0])
  assert.equal(q3.explanation, 'Sí. Claro. [UA1 T01]')
  assert.equal(b1.kind, 'open')
  assert.equal(b1.points, 2)
  assert.equal(b1.prompt, 'Explica algo largo que no cabe en una sola línea.')
  assert.equal(b1.explanation, 'La solución (1) y más (1).')
  assert.equal(t.solved, 4)
})

test('file names: unit and topic, level, mocks and their two files; same key as the test names', () => {
  const k = fileKey('Test_UA1_T01_Nivel_1_Basico.pdf')
  assert.deepEqual([k.code, k.level, k.global, k.solutions], ['UA1 T01', 1, false, false])
  assert.ok(sameTest(k, nameKey('UA1·T01 · Nivel 1 (Básico)')))
  assert.ok(!sameTest(k, nameKey('UA1·T01 · Nivel 2 (Intermedio)')))
  assert.ok(sameTest(fileKey('Test_Global_todo_Nivel_3_Avanzado.pdf'), nameKey('Global · Nivel 3')))
  const a = fileKey('A4_Simulacro_02_facil_enunciado.pdf')
  const b = fileKey('A4_Simulacro_02_facil_solucion.pdf')
  assert.equal(a.stem, b.stem)
  assert.ok(b.solutions && a.mock === 2)
})

test('import plan: pairs statement and solutions, matches existing tests and topics', () => {
  const q = (label: string, correct: number | null) => ({ label, kind: 'choice' as const, prompt: '¿?', options: ['a', 'b'], correct, explanation: '', points: null })
  const items = planImport(
    [
      { name: 'Test_UA1_T01_Nivel_1_Basico.pdf', test: { questions: [q('1', 0)], solved: 1 } },
      { name: 'A4_Simulacro_02_facil_enunciado.pdf', test: { questions: [q('1', null)], solved: 0 } },
      { name: 'A4_Simulacro_02_facil_solucion.pdf', test: { questions: [q('1', 1)], solved: 1 } },
      { name: 'Test_UA2_T03_Nivel_4_Experto.pdf', test: { questions: [q('1', null)], solved: 0 } },
    ],
    [{ id: 't1', name: 'UA1·T01 · Nivel 1 (Básico)', path: '' }],
    [{ id: 'top3', name: 'UA2·T03 — Análisis exploratorio' }],
    { 1: 'Básico', 4: 'Experto' },
  )
  assert.equal(items.length, 3)
  const ua1 = items.find((i) => i.key.code === 'UA1 T01')!
  assert.equal(ua1.existing?.id, 't1')
  const mock = items.find((i) => i.kind === 'mock')!
  assert.equal(mock.files.length, 2)
  assert.equal(mock.test.questions[0].correct, 1)
  assert.equal(mock.name, 'Simulacro 2 · fácil')
  const ua2 = items.find((i) => i.key.code === 'UA2 T03')!
  assert.equal(ua2.existing, null)
  assert.equal(ua2.topicId, 'top3')
  assert.equal(ua2.name, 'UA2·T03 · Nivel 4 (Experto)')
  assert.match(ua2.warning, /Sin respuestas/)
})

test('grading: blank counts as wrong, no penalty; the open part adds its points once all are scored', () => {
  const qs = [
    { label: '1', kind: 'choice' as const, correct: 0, points: null },
    { label: '2', kind: 'choice' as const, correct: 1, points: null },
    { label: '3', kind: 'choice' as const, correct: 2, points: null },
    { label: '4', kind: 'choice' as const, correct: 3, points: null },
    { label: 'B1', kind: 'open' as const, correct: null, points: 3 },
    { label: 'B2', kind: 'open' as const, correct: null, points: 1 },
  ]
  const r = scoreAnswers(qs, { '1': 0, '2': 1, '3': 0 })
  assert.deepEqual(r, { correct: 2, total: 4, score: 5 })
  assert.equal(withOpenPart(r.score, qs, { B1: { points: 2 } }), null)
  assert.equal(withOpenPart(r.score, qs, { B1: { points: 2 }, B2: { points: 0.5 } }), 5.5)
  assert.equal(withOpenPart(r.score, qs.slice(0, 4), {}), null)
})

test('test of a plan task: the link, else the name or unit, topic and level in its title', () => {
  const tests = [
    { id: 'a', name: 'UA1·T01 · Nivel 1 (Básico)', subject_id: 's' },
    { id: 'b', name: 'UA1·T01 · Nivel 2 (Intermedio)', subject_id: 's' },
    { id: 'c', name: 'Simulacro 3', subject_id: 'm' },
  ]
  const item = (title: string, extra = {}) => ({ test_id: null, kind: 'test', title, subject_id: 's', ...extra })
  assert.equal(testOfItem(item('x', { test_id: 'c' }), tests)?.id, 'c')
  assert.equal(testOfItem(item('IDS · Test UA1·T01 · Nivel 2 (Intermedio)'), tests)?.id, 'b')
  assert.equal(testOfItem(item('Test UA1 T01 Nivel 1'), tests)?.id, 'a')
  assert.equal(testOfItem(item('ML · Simulacro 3 · cronometrado', { kind: 'mock', subject_id: 'm' }), tests)?.id, 'c')
  assert.equal(testOfItem(item('IDS UA1·T01 · 1ª vuelta', { kind: 'study' }), tests), undefined)
})
