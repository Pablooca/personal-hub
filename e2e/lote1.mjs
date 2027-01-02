/**
 * End-to-end checks of Lotes 1 and 2 in an iPhone-sized page (390×844, margins 47/34, system in light mode).
 *
 *   npm run e2e                 both engines
 *   npm run e2e -- webkit 1A    one engine, and only the checks whose name contains «1A»
 *
 * Nothing here touches the real Supabase project: see server.mjs. Requirements: see browser.mjs.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { SLOT, open } from './browser.mjs'
import { BASE, INSETS, USER, session, startServer } from './server.mjs'

const SIZE = { width: 390, height: 844 }
const DIALOG = '[role=dialog]'
const PENDING = '/^Pendiente de enviar/'
const today = new Intl.DateTimeFormat('en-CA').format(new Date())

const args = process.argv.slice(2)
const engines = ['webkit', 'chromium'].filter((e) => !args.some((a) => a === 'webkit' || a === 'chromium') || args.includes(e))
const only = args.find((a) => a !== 'webkit' && a !== 'chromium')
// A port for each, so that the two engines can run at the same time in two terminals.
const PORT = (engines[0] === 'webkit' ? 5398 : 5399) + SLOT * 2
const APP = `http://localhost:${PORT}${BASE}`

// ------------------------------------------------------------ helpers
let b, srv, seed
const view = async (v) => {
  await b.js((x) => localStorage.setItem('ph-view', x), v)
  await b.goto(APP)
  await b.find({ css: 'main button' })
  await b.sleep(500)
}
/** Signed in to the fake Supabase with a copy of the demo data, on section `v`. */
async function start(v, extra = {}, migrated = true) {
  srv.api.mode = 'ok'
  srv.api.migrated = migrated
  srv.api.db = structuredClone(seed)
  srv.api.writes = []
  await b.goto(APP)
  await b.js((s, e) => {
    localStorage.clear()
    localStorage.setItem('sb-localhost-auth-token', s)
    for (const k in e) localStorage.setItem(k, e[k])
  }, session(), extra)
  await view(v)
}
const online = async () => {
  srv.api.mode = 'ok'
  await b.js(() => void dispatchEvent(new Event('online')))
}
const rows = (t) => srv.api.db[t]
const seen = (s) => b.count(s).then((n) => n > 0)
/** True if what is at the centre and near the corners of the element is the element itself. */
const uncovered = (s) =>
  b.on(s, (e) => {
    const r = e.getBoundingClientRect()
    return [[0.5, 0.5], [0.1, 0.15], [0.9, 0.85]].every(([x, y]) => e.contains(document.elementFromPoint(r.x + r.width * x, r.y + r.height * y)))
  })
const box = (s) => b.on(s, (e) => (({ x, y, width, height, bottom }) => ({ x, y, width, height, bottom }))(e.getBoundingClientRect()))

const QUICK = 'main form:has([placeholder="0,00"])'
async function expense(concept, amount) {
  await b.fill({ css: `${QUICK} [placeholder="0,00"]` }, amount)
  await b.fill({ css: `${QUICK} [placeholder="Descripción"]` }, concept)
  await b.click({ css: `${QUICK} button[type=submit]` })
}

// ------------------------------------------------------------ checks
const checks = []
const check = (name, fn) => checks.push({ name, fn })

for (const [mode, what] of [['offline', 'sin conexión'], ['503', 'con el servidor en 503']])
  check(`1A · 3 gastos ${what}: «Pendiente de enviar», sobreviven a una recarga y se sincronizan una vez`, async () => {
    await start('finance')
    const names = ['Cola uno', 'Cola dos', 'Cola tres']
    srv.api.mode = mode
    for (const [i, n] of names.entries()) {
      await expense(n, `${i + 1},50`)
      await b.find({ css: 'header *', text: `${i + 1} sin enviar` })
    }
    await b.find({ text: PENDING })
    assert.equal(await seen({ text: '/gasto (añadido|guardado|apuntado)|movimiento añadido/' }), false, 'dice que se guardó')
    assert.equal(rows('transactions').filter((t) => names.includes(t.concept)).length, 0)
    await view('finance')
    await b.find({ css: 'header *', text: '3 sin enviar' })
    await online()
    const sent = () => rows('transactions').filter((t) => names.includes(t.concept))
    await b.until('los 3 llegan al servidor', () => sent().length === 3)
    await b.until('desaparece el aviso de pendientes', async () => !(await seen({ css: 'header *', text: '/sin enviar/' })))
    assert.deepEqual(sent().map((t) => [t.concept, t.amount]), [['Cola uno', 1.5], ['Cola dos', 2.5], ['Cola tres', 3.5]])
    return `${sent().length} de 3, en orden y sin repetir`
  })

const openProject = async () => {
  await start('projects')
  await b.click({ css: 'main article' })
  await b.find({ css: 'main button', text: 'Todos los proyectos' })
  await b.fill({ label: 'Nombre del proyecto' }, 'Nombre nuevo')
}
const SAVE = { css: 'main button', text: 'Guardar' }

check('1A · ProjectDetail: si el servidor rechaza, no dice «guardado» y conserva lo escrito', async () => {
  await openProject()
  srv.api.mode = 'refuse'
  await b.click(SAVE)
  await b.find({ text: '/No se ha podido actualizar/' })
  assert.equal(await seen({ text: '/Proyecto guardado/' }), false)
  assert.equal(await b.on({ label: 'Nombre del proyecto' }, (e) => e.value), 'Nombre nuevo')
  srv.api.mode = 'ok'
  await b.click(SAVE)
  await b.find({ text: '/Proyecto guardado/' })
  assert.equal(rows('projects').filter((p) => p.title === 'Nombre nuevo').length, 1)
  return 'error visible; al reintentar, «Proyecto guardado» y 1 fila'
})
check('1A · ProjectDetail: con 503 dice «Pendiente de enviar», no «guardado»', async () => {
  await openProject()
  srv.api.mode = '503'
  await b.click(SAVE)
  await b.find({ text: PENDING })
  assert.equal(await seen({ text: '/Proyecto guardado/' }), false)
  await online()
  await b.until('se sincroniza', () => rows('projects').some((p) => p.title === 'Nombre nuevo'))
  return 'pendiente y luego sincronizado'
})

const openWriting = async () => {
  await start('languages')
  await b.click({ css: '[role=tab]', text: '/Redacc|Taller/' })
  await b.click({ css: 'button', text: 'Empezar esta redacción' })
  await b.fill({ css: 'textarea', ph: 'Escribe o pega aquí tu redacción…' }, 'Hallo Welt')
}
for (const mode of ['refuse', '503'])
  check(`1A · Workshop: ${mode === '503' ? 'con 503' : 'si el servidor rechaza'}, no hay éxito falso`, async () => {
    await openWriting()
    srv.api.mode = mode
    await b.click({ css: 'button', text: 'Guardar redacción' })
    await b.find({ text: mode === '503' ? PENDING : '/No se ha podido/' })
    assert.equal(await seen({ text: '/Redacción guardada/' }), false)
    const mine = () => rows('language_writings').filter((w) => JSON.stringify(w).includes('Hallo Welt'))
    if (mode === 'refuse') {
      assert.equal(await b.on({ css: 'textarea', ph: 'Escribe o pega aquí tu redacción…' }, (e) => e.value), 'Hallo Welt')
      srv.api.mode = 'ok'
      await b.click({ css: 'button', text: 'Guardar redacción' })
      await b.find({ text: '/Redacción guardada/' })
    } else await online()
    await b.until('llega al servidor', () => mine().length === 1)
    return mode === '503' ? 'pendiente y luego sincronizada' : 'el texto sigue; al reintentar, 1 fila'
  })

check('1B · Oscuro aunque el sistema esté en claro', async () => {
  await start('overview', { 'ph-theme': 'light' })
  const r = await b.js(() => ({ light: matchMedia('(prefers-color-scheme: light)').matches, dark: document.documentElement.classList.contains('dark'), bg: getComputedStyle(document.body).backgroundColor }))
  assert.deepEqual([r.light, r.dark], [true, true])
  assert.ok(r.bg.match(/\d+/g).slice(0, 3).every((c) => c < 40), r.bg)
  return `sistema en claro, fondo ${r.bg}`
})
check('1B · «Guardar» del proyecto queda por encima de la barra inferior', async () => {
  await openProject()
  const nav = await box({ css: 'nav.fixed' })
  assert.equal(Math.round(nav.bottom), SIZE.height)
  for (const end of [false, true]) {
    await b.js((e) => scrollTo(0, e ? 99999 : 0), end)
    await b.sleep(150)
    assert.equal(await uncovered(SAVE), true, 'tapado')
    const s = await box(SAVE)
    assert.ok(s.bottom <= nav.y && s.height >= 43.5, JSON.stringify(s))
  }
  const s = await box(SAVE)
  return `acaba en y=${Math.round(s.bottom)}, la barra empieza en y=${Math.round(nav.y)}`
})
check('1B · Estado del proyecto editable desde la lista móvil', async () => {
  await start('projects')
  await b.click({ css: 'main [role=tab]', text: 'Lista' })
  const sel = { css: 'main ul select' }
  const r = await box(sel)
  assert.ok(r.height >= 43.5)
  const before = new Map(rows('projects').map((p) => [p.id, p.status]))
  const next = (await b.on(sel, (e) => e.value)) === 'review' ? 'paused' : 'review'
  await b.select(sel, next)
  await b.until('llega al servidor', () => rows('projects').some((p) => before.get(p.id) !== p.status && p.status === next))
  assert.equal(await seen({ css: 'main button', text: 'Todos los proyectos' }), false, 'se ha abierto el proyecto')
  return `${Math.round(r.height)} px de alto, guardado sin abrir el proyecto`
})
check('1B · Cabecera con «+» y búsqueda fija tras el scroll', async () => {
  await start('overview')
  await b.js(() => scrollTo(0, 1500))
  await b.sleep(200)
  assert.ok((await b.js(() => scrollY)) > 500)
  const at = []
  for (const label of ['Añadir', 'Buscar']) {
    const s = { css: 'header button', label }
    assert.equal(await uncovered(s), true, label)
    const r = await box(s)
    assert.ok(r.y >= INSETS.top && r.y < 110 && r.width >= 43.5 && r.height >= 43.5, JSON.stringify(r))
    at.push(Math.round(r.y))
  }
  await b.click({ css: 'header button', label: 'Buscar' })
  await b.find({ label: 'Buscar en todo' })
  return `los dos visibles en y=${at[0]}, bajo la hora del iPhone (${INSETS.top} px)`
})
check('1B · Pregunta antes de cerrar un formulario con cambios sin guardar', async () => {
  await start('overview')
  const openTask = async () => {
    await b.click({ css: 'header button', label: 'Añadir' })
    await b.click({ css: `${DIALOG} button`, text: 'Tarea' })
  }
  await openTask()
  const field = { ph: 'p. ej. Escribir al tutor' }
  await b.fill(field, 'a medias')
  for (const close of [() => b.click({ css: 'button', label: 'Cerrar' }), () => b.escape()]) {
    await close()
    await b.find({ css: '[role=alertdialog]' })
    await b.click({ css: '[role=alertdialog] button', text: 'Seguir editando' })
    assert.equal(await b.on(field, (e) => e.value), 'a medias')
  }
  await b.click({ css: 'button', label: 'Cerrar' })
  await b.click({ css: '[role=alertdialog] button', text: 'Descartar' })
  await b.until('se cierra', async () => !(await seen({ css: DIALOG })))
  await openTask()
  await b.click({ css: 'button', label: 'Cerrar' })
  await b.until('sin cambios se cierra sin preguntar', async () => !(await seen({ css: `${DIALOG},[role=alertdialog]` })))
  return 'con ✕ y con Esc; sin cambios no pregunta'
})

/** A win against a hand-typed rival, with a note, through the quick log. */
async function quickLog(rival, note) {
  await start('birmingham')
  await b.click({ css: 'main [role=tab]', text: '/Registro/' }).catch(() => {})
  await b.click({ css: 'main button', text: 'Registro rápido' })
  await b.click({ css: `${DIALOG} [role=radio]`, text: '/^BO1/' })
  await b.click({ css: `${DIALOG} [role=radio]`, text: '/^W/' })
  await b.fill({ css: `${DIALOG} input`, ph: '/Busca otro arquetipo/' }, rival)
  await b.click({ css: `${DIALOG} button`, text: '/Más:/' })
  await b.fill({ css: `${DIALOG} input, ${DIALOG} textarea`, label: 'Nota' }, note)
  await b.click({ css: `${DIALOG} button`, text: 'Guardar' })
  return b.until('la partida llega al servidor', () => rows('pokemon_matches').find((m) => m.opponent_deck_name === rival))
}
check('1C · Un rival escrito a mano no se agrupa en «Other»', async () => {
  const m = await quickLog('Mazo Raro Uno', 'n')
  rows('pokemon_matches').push({ ...m, id: crypto.randomUUID(), opponent_deck_name: 'Mazo Raro Dos' }, { ...m, id: crypto.randomUUID(), opponent_deck_name: 'Other', opponent_archetype: 'other' })
  await view('birmingham')
  await b.click({ css: 'main [role=tab]', text: '/Registro/' }).catch(() => {})
  await b.find({ css: 'main td', text: '/Mazo Raro Uno/' })
  const list = await b.js(() => [...document.querySelectorAll('main table tbody tr')].map((r) => r.innerText.replace(/\s+/g, ' ')))
  const games = (name) => list.filter((t) => t.includes(`${name} `)).map((t) => Number(t.match(/(\d+) partidas?/)?.[1]))
  assert.deepEqual([games('Mazo Raro Uno'), games('Mazo Raro Dos'), games('Other')], [[1], [1], [1]], list.join(' / '))
  return '3 filas separadas con 1 partida cada una: Uno, Dos y Other'
})
check('1C · Editar una victoria con nota conserva la nota', async () => {
  await quickLog('Mazo Raro Uno', 'Nota de victoria')
  await b.js(() => localStorage.setItem('ph-pokemon-tab', 'tcg:matches'))
  await view('pokemon')
  if (!(await seen({ css: 'main *', text: 'Mazo Raro Uno' }))) await b.click({ css: 'main button, main [role=tab]', text: 'Partidas' })
  await b.click({ text: '/Mazo Raro Uno/' })
  await b.fill({ css: `${DIALOG} input`, label: '/Nombre del rival/' }, 'Ana')
  await b.click({ css: `${DIALOG} button`, text: 'Guardar' })
  const m = await b.until('se guarda', () => rows('pokemon_matches').find((x) => x.opponent_deck_name === 'Mazo Raro Uno' && x.opponent_name === 'Ana'))
  assert.equal(m.lesson, 'Nota de victoria')
  return `rival «${m.opponent_name}», nota «${m.lesson}»`
})
check('1C · La calculadora BO3 usa un 14,5 % de empates', async () => {
  await start('pokemon')
  await b.click({ css: 'main button, main [role=tab]', text: 'Calculadora' })
  await b.find({ css: 'main p, main span, main div', text: '/14,5\\s?% de empates/' })
  return b.js(() => document.querySelector('main').innerText.match(/14,5\s?% de empates[^(]*/)[0].trim())
})

/** Opens the import with a bank statement on top of a 200 € transfer to savings, already saved, of the same day. */
async function openImport(lines) {
  await start('finance')
  const savings = rows('accounts').find((a) => a.kind === 'savings').name
  rows('transactions').push({ ...rows('transactions')[0], id: crypto.randomUUID(), type: 'investment', amount: 200, date: today, account: savings, concept: 'Ahorro', category: 'savings' })
  await view('finance')
  await b.click({ css: 'main button', label: '/Importar/' }).catch(() => b.click({ css: 'main button', text: '/Importar banco/' }))
  const [y, m, d] = today.split('-')
  await b.upload({ css: `${DIALOG} input[type=file]` }, 'extracto.csv', 'text/csv', ['Fecha;Concepto;Importe', ...lines.map(([c, a]) => `${d}/${m}/${y};${c};${a}`)].join('\n'))
  await b.find({ css: `${DIALOG} *`, text: `/${lines[0][0]}/` })
}
const imported = (c) => rows('transactions').filter((t) => t.concept.includes(c)).map((t) => [t.type, t.amount])
check('1D · Importes «1.234», «1.234,56» y «12,50» del extracto', async () => {
  await openImport([['Alfa', '-1.234'], ['Beta', '-1.234,56'], ['Gamma', '-12,50']])
  await b.click({ css: `${DIALOG} button`, text: '/^Importar 3/' })
  await b.until('se importan', () => imported('Gamma').length)
  assert.deepEqual([imported('Alfa'), imported('Beta'), imported('Gamma')], [[['expense', 1234]], [['expense', 1234.56]], [['expense', 12.5]]])
  return '1234 · 1234.56 · 12.5'
})
check('1D · Bizum +200 € y ahorro de 200 € el mismo día: entra, y el duplicado se rescata', async () => {
  await openImport([['Bizum de Ana', '200,00'], ['Traspaso', '-200,00']])
  assert.equal(await b.on({ css: `${DIALOG} input[type=checkbox], ${DIALOG} [role=checkbox]`, label: '/Bizum de Ana/' }, (e) => e.checked ?? e.ariaChecked === 'true'), true)
  await b.click({ css: `${DIALOG} summary` })
  await b.click({ css: `${DIALOG} input[type=checkbox], ${DIALOG} [role=checkbox]`, label: '/Traspaso/' })
  await b.click({ css: `${DIALOG} button`, text: '/^Importar 2/' })
  await b.until('se importan las dos', () => imported('Bizum de Ana').length === 1 && imported('Traspaso').length === 1)
  return 'Bizum marcado de entrada; el traspaso duplicado, rescatado a mano'
})
check('1D · La categoría inicial no es «Restaurantes»', async () => {
  await start('finance')
  const first = await b.on({ css: `${QUICK} select` }, (e) => [e.value, e.selectedOptions[0].textContent.trim()])
  assert.equal(first[0], 'uncategorized')
  await expense('Sin elegir', '1.234')
  const t = await b.until('se guarda', () => rows('transactions').find((x) => x.concept === 'Sin elegir'))
  assert.deepEqual([t.amount, t.category], [1234, 'uncategorized'])
  return `«${first[1]}»; «1.234» se guarda como ${t.amount} €`
})

// ------------------------------------------------------------ Lote 2
const PREFS = { 'ph-mobile-bar': '["tasks","daily","calendar","finance"]', 'ph-ptcgl-player': 'Ash', 'ph-bham-reasons': '["Mal sorteo"]', 'ph-decklist-player': '{"player":"Nombre inventado"}' }
const local = () => b.js((keys) => Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])), Object.keys(PREFS))
const ROADMAP_TITLE = 'boxlab: métricas avanzadas de baloncesto en la terminal'
/** The first project becomes one created from the roadmap before the link existed, and is renamed. */
async function renameRoadmapProject(migrated) {
  await start('overview', PREFS, migrated)
  const p = rows('projects')[0]
  p.title = ROADMAP_TITLE
  if (migrated) for (const x of rows('projects')) x.roadmap_id = null
  await view('projects')
  await b.click({ css: 'main article', text: '/boxlab/' })
  await b.fill({ label: 'Nombre del proyecto' }, 'Mi boxlab')
  await b.click(SAVE)
  await b.until('se guarda', () => p.title === 'Mi boxlab')
  return p
}

check('2A · Sin la migración todo sigue igual: se guarda, no se toca nada nuevo ni el navegador', async () => {
  const p = await renameRoadmapProject(false)
  await b.find({ text: '/lote2_1_migrar.sql/' })
  await b.sleep(4500) // the preferences are looked at every 4 s
  assert.ok(!('roadmap_id' in p))
  assert.deepEqual(srv.api.writes.filter((w) => /user_settings|project_checklists/.test(w)), [])
  assert.deepEqual(await local(), PREFS)
  assert.equal(await seen({ css: 'header *', text: '/rechazado|sin enviar/' }), false)
  return 'aviso con el script que falta, 0 escrituras en tablas nuevas, preferencias intactas'
})
check('2A · Con la migración, un proyecto del roadmap conserva su enlace al cambiar de nombre', async () => {
  const p = await renameRoadmapProject(true)
  assert.equal(p.roadmap_id, 'boxlab')
  return `«${p.title}» → ${p.roadmap_id}`
})
check('2A · Las preferencias se copian sin cambiar las del navegador y llegan a otro dispositivo', async () => {
  await start('overview', PREFS)
  const saved = () => Object.fromEntries(rows('user_settings').map((r) => [r.key, r.value]))
  const { 'ph-decklist-player': _, ...shared } = PREFS
  await b.until('suben las 3', () => rows('user_settings').length === 3)
  assert.deepEqual(saved(), shared)
  assert.deepEqual(await local(), PREFS)
  // Another device: same account, empty browser.
  const auth = session()
  await b.js((s) => (localStorage.clear(), localStorage.setItem('sb-localhost-auth-token', s)), auth)
  await view('overview')
  await b.until('bajan', async () => (await local())['ph-ptcgl-player'] === 'Ash')
  assert.deepEqual(await local(), { ...shared, 'ph-decklist-player': null })
  await b.find({ css: 'nav button', text: 'Tareas' })
  assert.equal(rows('user_settings').length, 3)
  // And a change made here goes up, once.
  await b.js(() => localStorage.setItem('ph-ptcgl-player', 'Misty'))
  await b.until('sube el cambio', () => saved()['ph-ptcgl-player'] === 'Misty')
  assert.equal(rows('user_settings').length, 3)
  return '3 de 3 iguales; los datos personales de la decklist no salen del navegador'
})
check('2A · Dos dispositivos con valores distintos: ninguno se pisa', async () => {
  await start('overview')
  rows('user_settings').push({ id: '22222222-2222-4222-8222-222222222222', user_id: USER.id, key: 'ph-ptcgl-player', value: 'Brock', created_at: '2027-01-01T00:00:00Z' })
  await b.js(() => localStorage.setItem('ph-ptcgl-player', 'Ash'))
  await view('overview')
  await b.sleep(5000)
  assert.equal(await b.js(() => localStorage.getItem('ph-ptcgl-player')), 'Ash')
  assert.equal(rows('user_settings')[0].value, 'Brock')
  return 'cada uno conserva el suyo hasta que cambies uno'
})

const hash = () => b.js(() => location.hash)
const at = (want) => b.until(`la dirección ${want}`, async () => (want instanceof RegExp ? want.test(await hash()) : (await hash()) === want))
const dialogs = () => b.count({ css: DIALOG })
/** Opens the app at an address, as from a link or reloading. */
const visit = async (h) => {
  await b.goto('about:blank').catch(() => {})
  await b.goto(APP + h)
  await b.find({ css: 'main button' })
  await b.sleep(400)
}
check('2B · Cada sección y ficha se abre y se recarga por su dirección bajo /personal-hub/', async () => {
  await start('overview')
  const p = rows('projects')[0]
  const s = rows('study_subjects')[0]
  const t = rows('tournaments')[0]
  const d = rows('tcg_decks')[0]
  const places = [
    ['#/inicio'], ['#/plan-diario'], ['#/idiomas/fr/examenes'], ['#/calendario'], ['#/tareas'], ['#/finanzas'], ['#/running/estimador'], ['#/salud/pasos'], ['#/birmingham/metajuego'], ['#/chuletas/docker'],
    [`#/proyectos/${p.id}`, p.title, 'Todos los proyectos'], [`#/estudios/asignatura/${s.id}`, s.name, rows('study_programs').find((x) => x.id === s.program_id).name], [`#/pokemon/${t.game}/torneos/${t.id}`, t.name, 'Torneos'], [`#/pokemon/tcg/mazos?ver=mazo:${d.id}`, d.name],
  ]
  for (const [h, name, parent] of places) {
    const dialog = h.includes('?ver=')
    await visit(h)
    if (name) await b.until(`${h} enseña «${name}»`, () => b.js((n, css) => [...document.querySelectorAll(css)].some((e) => (e.value ?? '').includes(n) || e.textContent.includes(n)), name, dialog ? `${DIALOG}, ${DIALOG} input` : 'main'))
    // The card itself, not the list that also names it.
    if (parent) await b.find({ css: 'main button', text: parent })
    if (h.includes('/torneos/')) await b.find({ css: 'main h2', text: t.name })
    await at(h)
    assert.equal(await dialogs(), dialog ? 1 : 0, h)
  }
  return `${places.length} direcciones`
})
check('2B · Atrás vuelve de la ficha a la lista, donde estaba, y luego a la sección anterior', async () => {
  await start('overview')
  await b.js(() => (location.hash = '#/proyectos'))
  await b.click({ css: 'main article', nth: 3 })
  await at(/^#\/proyectos\/.+/)
  await b.back()
  await at('#/proyectos')
  await b.find({ css: 'main article' })
  await b.until('la lista vuelve a su sitio', () => b.js(() => scrollY > 50))
  await b.back()
  await at('#/inicio')
  return 'ficha, lista con su desplazamiento, Inicio'
})
check('2B · Atrás cierra la ventana y no la página; con cambios, pregunta', async () => {
  await start('tasks')
  await b.click({ css: 'main button, main article, main [role=button]', text: new RegExp(rows('project_tasks').find((t) => t.status === 'todo').title.replace(/[.*+?^${}()|[\]\\]/g, '.')).toString() })
  await at(/^#\/tareas\?ver=tarea:/)
  await b.back()
  await b.until('se cierra', async () => (await dialogs()) === 0)
  assert.equal(await hash(), '#/tareas')
  // And with something written.
  await b.js(() => history.forward())
  await b.sleep(300)
  assert.equal(await dialogs(), 0)
  const t = rows('project_tasks')[0]
  await visit(`#/tareas?ver=tarea:${t.id}`)
  await b.fill({ css: `${DIALOG} input:not([type=checkbox]):not([type=date])` }, 'Título a medias')
  for (let i = 0; i < 2; i++) {
    await b.back()
    await b.find({ css: '[role=alertdialog] button', text: 'Seguir editando' })
    await b.click({ css: '[role=alertdialog] button', text: 'Seguir editando' })
    await b.until('sigue abierta', async () => (await b.count({ css: '[role=alertdialog]' })) === 0)
  }
  assert.equal(await b.on({ css: `${DIALOG} input:not([type=checkbox]):not([type=date])` }, (e) => e.value), 'Título a medias')
  await b.back()
  await b.click({ css: '[role=alertdialog] button', text: 'Descartar' })
  await b.until('se cierra', async () => (await dialogs()) === 0)
  await at('#/tareas')
  assert.notEqual(t.title, 'Título a medias')
  return 'limpia se cierra; con cambios pregunta 3 de 3 veces y no pierde el texto'
})
check('2B · Atrás en un proyecto sin guardar pregunta; descartar lleva a la lista', async () => {
  await openProject()
  await at(/^#\/proyectos\/.+/)
  await b.back()
  await b.click({ css: '[role=alertdialog] button', text: 'Seguir editando' })
  assert.equal(await b.on({ label: 'Nombre del proyecto' }, (e) => e.value), 'Nombre nuevo')
  await b.sleep(200)
  await b.back()
  await b.click({ css: '[role=alertdialog] button', text: 'Descartar' })
  await at('#/proyectos')
  await b.find({ css: 'main article' })
  assert.equal(rows('projects').some((p) => p.title === 'Nombre nuevo'), false)
  return 'nada guardado, nada perdido sin preguntar'
})
check('2B · Buscar y abrir un resultado deja un solo paso atrás', async () => {
  await start('finance')
  await b.js(() => dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true })))
  const p = rows('projects')[1]
  await b.fill({ css: `${DIALOG} [role=combobox]` }, p.title)
  await b.click({ css: `${DIALOG} button, ${DIALOG} [role=option]`, text: new RegExp(p.title.slice(0, 12).replace(/[^\w ]/g, '.')).toString() })
  await at(`#/proyectos/${p.id}`)
  await b.back()
  await at('#/finanzas')
  assert.equal(await dialogs(), 0)
  return 'Finanzas → búsqueda → proyecto → Atrás → Finanzas'
})

// Each later task has its own file in checks/, with the same helpers.
for (const f of readdirSync(new URL('./checks/', import.meta.url)).sort())
  (await import(`./checks/${f}`)).default({
    check, assert, start, view, visit, at, hash, dialogs, rows, seen, box, uncovered, online, today, APP, DIALOG, PENDING,
    get b() { return b },
    get srv() { return srv },
  })

// ------------------------------------------------------------ run
const root = fileURLToPath(new URL('..', import.meta.url))
const dist = mkdtempSync(join(tmpdir(), 'hub-e2e-'))
// Variables of the process win over .env files: this build only knows the fake project.
const build = spawnSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir'], { cwd: root, encoding: 'utf8', env: { ...process.env, VITE_SUPABASE_URL: `http://localhost:${PORT}`, VITE_SUPABASE_ANON_KEY: 'e2e', VITE_BASE_PATH: BASE } })
if (build.status) throw new Error(build.stderr)
srv = await startServer(dist, PORT)
let failed = 0
try {
  for (const engine of engines) {
    b = await open(engine, SIZE)
    try {
      await b.goto(APP)
      // The demo data, as the app itself writes it, is the content of the fake project.
      await b.js(() => localStorage.setItem('ph-mode', 'demo'))
      await b.goto(APP)
      const demo = JSON.parse(await b.until('datos de demostración', () => b.js(() => localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('ph-demo-dataset'))))))
      seed = Object.fromEntries(Object.entries(demo).map(([t, list]) => [t, Array.isArray(list) ? list.map((r) => ({ ...r, user_id: USER.id })) : list]))
      seed.study_plan_items = [] // the app moves the overdue ones by itself, which adds writes to the queue
      console.log(`\n${b.name}, ${SIZE.width}×${SIZE.height}`)
      for (const { name, fn } of checks.filter((c) => !only || c.name.includes(only)))
        try {
          console.log(`  OK     ${name} → ${await fn()}`)
        } catch (e) {
          failed++
          const out = join(tmpdir(), 'hub-e2e-fallos')
          mkdirSync(out, { recursive: true })
          const file = join(out, `${engine}-${checks.findIndex((c) => c.name === name)}.png`)
          writeFileSync(file, await b.shot().catch(() => ''))
          console.log(`  FALLO  ${name} → ${e.message.split('\n')[0]} (${file})`)
        }
    } finally {
      await b.close()
    }
  }
} finally {
  srv.close()
  rmSync(dist, { recursive: true, force: true })
}
console.log(failed ? `\n${failed} fallos` : '\nTodo correcto')
process.exit(failed ? 1 : 0)
