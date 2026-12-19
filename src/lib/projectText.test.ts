import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blocksOf, isDataSection, linkOf, parseDescription, parseNotes, termOf } from './projectText.ts'
import { ROADMAP, projectRow } from '../data/roadmap/index.ts'

test('notes: key lines on top, then sections', () => {
  const n = parseNotes('Lenguaje: C\nNivel: Repaso\nlibre\n\n## Empezar\ngh repo create x --public\n\n## Datos\nUn CSV.\n')
  assert.deepEqual(n.meta, [['Lenguaje', 'C'], ['Nivel', 'Repaso']])
  assert.deepEqual(n.intro, ['libre'])
  assert.deepEqual(n.sections.map((s) => [s.title, s.lines]), [['Empezar', ['gh repo create x --public']], ['Datos', ['Un CSV.']]])
  assert.ok(isDataSection('Datos') && isDataSection('Descargar los datos') && !isDataSection('Arquitectura'))
})

test('blocks: lists, checklists, commands and paragraphs', () => {
  const b = blocksOf(['1. uno', '2. dos', '- [ ] hecho no', '- [x] hecho', '- a: b', 'gh repo create x', 'texto', 'sigue'])
  assert.deepEqual(b.map((x) => x.kind), ['ol', 'check', 'ul', 'code', 'p'])
  assert.deepEqual(b[1], { kind: 'check', items: [{ done: false, text: 'hecho no' }, { done: true, text: 'hecho' }] })
  assert.deepEqual(b[4], { kind: 'p', text: 'texto sigue' })
  assert.deepEqual(termOf('Elo: un sistema de puntos'), ['Elo', 'un sistema de puntos'])
  assert.equal(termOf('Mira https://x.y: aquí'), null)
  assert.deepEqual(linkOf('- LaLiga 2024-25 en CSV (380 partidos; columnas A, B): https://x.y/SP1.csv'), { label: 'LaLiga 2024-25 en CSV (380 partidos; columnas A, B)', url: 'https://x.y/SP1.csv' })
})

test('description: tags line and headed parts; plain text stays as it is', () => {
  const d = parseDescription('Fútbol · C · Repaso · Repositorio público\n\nQUÉ ES\nUn programa.\n\nPOR QUÉ HACERLO\nPara repasar.')
  assert.deepEqual(d.tags, ['Fútbol', 'C', 'Repaso', 'Repositorio público'])
  assert.deepEqual(d.parts, [{ heading: 'QUÉ ES', text: 'Un programa.' }, { heading: 'POR QUÉ HACERLO', text: 'Para repasar.' }])
  assert.deepEqual(parseDescription('Un proyecto mío. Con dos frases.'), { tags: [], parts: [{ heading: null, text: 'Un proyecto mío. Con dos frases.' }] })
})

test('every roadmap project: data and download links are found, nothing left before the sections', () => {
  for (const p of ROADMAP) {
    const row = projectRow(p)
    const n = parseNotes(row.notes)
    assert.deepEqual(n.intro, [], p.id)
    const data = n.sections.filter((s) => isDataSection(s.title))
    assert.equal(data.length, 2, p.id)
    const links = data.flatMap((s) => s.lines).map(linkOf).filter(Boolean)
    assert.equal(links.length, p.downloads!.length, p.id)
    assert.ok(parseDescription(row.description).tags.length >= 4)
  }
})
