/** Projects ↔ cheat sheets, checklists of a project and my matchups in a tournament. */
import { randomUUID } from 'node:crypto'
import { SHEET_TITLES } from '../../src/lib/projectSheets.ts'

export default (t) => {
  const { check, assert, start, view, visit, at, rows, seen, box } = t
  const LOCAL = '{"kickoff":["repositorio-el-dia-1/Licencia, si va a ser público"]}'
  const local = () => t.b.js(() => localStorage.getItem('ph-checklists'))
  const lists = () => t.b.js(() => [...document.querySelectorAll('ul[aria-label="Checklists del proyecto"] button')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()))
  const ticks = { css: 'main [id^="cs-"] [role=checkbox], main [id^="cs-"] input[type=checkbox]' }
  const ticked = () => t.b.js((css) => [...document.querySelectorAll(css)].filter((e) => e.checked || e.ariaChecked === 'true' || e.getAttribute('aria-checked') === 'true').length, ticks.css)
  const OWNER = { css: 'main select', label: 'Marcas de' }
  /** A project of the roadmap, as it is created, with two cited sections. */
  async function project(migrated = true) {
    await start('projects', { 'ph-checklists': LOCAL }, migrated)
    const p = rows('projects')[1]
    p.notes = 'Stack: Python\n\n## Secciones del hub (Cheat Sheets)\n- Docker > Compose para el entorno local\n- Python > Colecciones'
    p.repo_url = 'https://github.com/example/hub'
    await visit(`#/proyectos/${p.id}`)
    // What the server has, not the copy of the browser.
    await t.b.find({ css: 'main button', text: '/^Compose/' })
    return p
  }
  const KICKOFF = { css: 'main button', text: new RegExp(SHEET_TITLES.kickoff).toString() }

  check('2F · Un proyecto abre la sección de su chuleta y Atrás vuelve a él; repositorio a la vista', async () => {
    const p = await project()
    const repo = await box({ css: `main a[href="${p.repo_url}"]` })
    assert.ok(repo.bottom < 844 && repo.height >= 43.5, JSON.stringify(repo))
    await t.b.click({ css: 'main button', text: '/^Compose para el entorno localDocker$/' })
    await at('#/chuletas/docker/compose-para-el-entorno-local')
    await t.b.find({ css: '#cs-compose-para-el-entorno-local' })
    await t.b.back()
    await at(`#/proyectos/${p.id}`)
    await t.b.find(KICKOFF)
    p.repo_url = 'http://example.com/repo'
    await visit(`#/proyectos/${p.id}`)
    await t.b.find(KICKOFF)
    assert.equal(await seen({ css: 'main a[href^="http:"]' }), false, 'enlaza a http')
    return 'Compose de Docker → Atrás → proyecto; una dirección http no se enlaza'
  })

  check('2F · Casillas de un proyecto: llegan al servidor, siguen al recargar y las locales no cambian', async () => {
    const p = await project()
    await t.b.click(KICKOFF)
    await at('#/chuletas/kickoff')
    await t.b.until('el proyecto ya está elegido', () => t.b.on(OWNER, (e, id) => e.value === id, p.id))
    assert.equal(await ticked(), 0)
    // Faster than the server answers: one list, with the three.
    for (const nth of [0, 1, 2]) await t.b.click({ ...ticks, nth })
    const mine = () => rows('project_checklists').filter((r) => r.project_id === p.id && r.sheet_id === 'kickoff')
    await t.b.until('llegan las 3', () => mine()[0]?.ticked.length === 3)
    await t.b.click({ ...ticks, nth: 1 })
    await t.b.until('se quita una', () => mine()[0].ticked.length === 2)
    assert.equal(mine().length, 1)
    await visit('#/chuletas/kickoff')
    await t.b.until('siguen al recargar', async () => (await ticked()) === 2)
    await visit(`#/proyectos/${p.id}`)
    await t.b.until('progreso en el proyecto', async () => (await lists())[0] === 'Project Kickoff 2/27')
    assert.equal(await local(), LOCAL)
    // The ones of this device are still there, and only go to the project when asked to.
    await t.b.click(KICKOFF)
    await t.b.click({ css: 'main button', text: '/^Copiar aquí la marca de este dispositivo$/' })
    await t.b.until('se copia', () => mine()[0].ticked.length === 3)
    assert.equal(await local(), LOCAL)
    await t.b.select(OWNER, '')
    await t.b.until('las de este dispositivo', async () => (await ticked()) === 1)
    assert.equal(mine()[0].ticked.length, 3)
    return '3 marcadas y 1 quitada en una sola fila; 2/27 en la ficha; copia solo con el botón'
  })

  check('2F · Casillas sin conexión: se ven, quedan pendientes y se sincronizan una vez', async () => {
    const p = await project()
    await t.b.click(KICKOFF)
    await t.b.find(OWNER)
    t.srv.api.mode = 'offline'
    for (const nth of [0, 1]) await t.b.click({ ...ticks, nth })
    await t.b.find({ css: 'header *', text: '/sin enviar/' })
    assert.equal(await ticked(), 2)
    await t.online()
    await t.b.until('llegan', () => rows('project_checklists')[0]?.ticked.length === 2)
    assert.equal(rows('project_checklists').length, 1)
    assert.equal(rows('project_checklists')[0].project_id, p.id)
    return '1 fila con 2 marcas'
  })

  check('2F · Sin la migración, las casillas son las de siempre y no se escribe nada nuevo', async () => {
    await project(false)
    assert.ok(!(await lists())[0].includes('/'), 'enseña progreso')
    await t.b.click(KICKOFF)
    await t.b.until('la marca local', async () => (await ticked()) === 1)
    assert.equal(await seen({ css: 'main select' }), false)
    await t.b.click({ ...ticks, nth: 0 })
    assert.equal(await ticked(), 2)
    await t.b.sleep(500)
    assert.deepEqual(t.srv.api.writes, [])
    assert.equal(JSON.parse(await local()).kickoff.length, 2)
    return '0 escrituras; la casilla se guarda en este dispositivo'
  })

  check('2F · Torneo: el cálculo con mis emparejamientos dice en cuántas partidas se basa y no cambia nada solo', async () => {
    await start('pokemon')
    const deck = rows('tcg_decks')[0]
    const tour = rows('tournaments').find((x) => x.game === 'tcg')
    // Only these matches: 4-1-1 against Dragapult, 1 against a deck nobody plays.
    Object.assign(tour, { deck_id: deck.id, status: 'planned', players: 64, swiss_rounds: 6 })
    for (const d of rows('tcg_decks')) d.parent_id = null
    t.srv.api.db.tournament_rounds = []
    const model = rows('pokemon_matches').find((m) => m.game === 'tcg')
    const match = (result, opponent_deck_name) => ({ ...model, id: randomUUID(), deck_id: deck.id, result, games: [], opponent_archetype: 'other', opponent_icons: [], opponent_deck_name })
    t.srv.api.db.pokemon_matches = [...['win', 'win', 'win', 'win', 'loss', 'tie'].map((r) => match(r, 'Dragapult')), match('win', 'Mazo Raro')]
    await visit(`#/pokemon/tcg/torneos/${tour.id}`)
    const CARD = { css: 'main section', text: '/^Con mis emparejamientos/' }
    await t.b.find({ ...CARD, text: '/Basado en 5 partidas con ganador/' })
    const text = await t.b.on(CARD, (e) => e.innerText.replace(/\s+/g, ' '))
    for (const want of [/Sin contar un empate/, /Además, 1 partida contra mazos de fuera o sin identificar solo cuenta en la media/, /Son pocas partidas/, /4-1-1 6 partidas/]) assert.match(text, want)
    const key = () => t.b.js((id) => localStorage.getItem(`ph-win-rate:${id}`), tour.id)
    assert.equal(await key(), null)
    const pct = Number(text.match(/Usar (\d+) %/)[1])
    await t.b.click({ css: 'main button', text: `Usar ${pct} %` })
    await t.b.find({ css: 'main button', text: 'En uso' })
    assert.equal(await key(), String(pct))
    // In the calculator too, with the same deck.
    await t.b.click({ css: 'main button', text: '/Simular con abandonos/' })
    await t.b.find({ ...CARD, text: '/Basado en 5 partidas con ganador/' })
    return `${pct} % a partir de 5 partidas, con aviso; solo se usa al pulsar`
  })
}
