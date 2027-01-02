/** 2D: everything from the «+». `t.b` (browser) and `t.srv` (fake server) only exist inside a check. */
export default (t) => {
  const { check, assert, start, view, visit, at, rows, seen, online, today, DIALOG, PENDING } = t
  const openAdd = () => t.b.click({ css: 'header button', label: 'Añadir' })
  const add = async (what) => {
    await openAdd()
    await t.b.click({ css: `${DIALOG} button`, text: what })
  }
  const closed = () => t.b.until('se cierra', async () => (await t.dialogs()) === 0)
  /** A BO1 loss going second against someone typed by hand. */
  const logGame = async (rival) => {
    await t.b.click({ css: `${DIALOG} [role=radio]`, text: '/^BO1/' })
    await t.b.click({ css: `${DIALOG} [role=radio]`, text: '/^LL?$/' })
    await t.b.fill({ css: `${DIALOG} input`, ph: '/Busca otro arquetipo/' }, rival)
    await t.b.click({ css: `${DIALOG} [role=radio]`, text: 'Going 2nd' })
    await t.b.click({ css: `${DIALOG} button`, text: 'Guardar' })
    const m = await t.b.until('llega al servidor', () => rows('pokemon_matches').find((x) => x.opponent_deck_name === rival))
    await closed()
    assert.deepEqual([m.game, m.format, m.result, m.went_first, m.date, m.opponent_archetype, m.games.length], ['tcg', 'bo1', 'loss', false, today, 'other', 1])
    assert.ok(rows('tcg_decks').some((d) => d.id === m.deck_id), 'sin lista')
    return m
  }

  check('2D · Partida desde el «+» en Tareas llega al servidor con sus campos', async () => {
    await start('tasks')
    await add('Partida')
    const m = await logGame('Rival del más')
    await at('#/tareas')
    return `${m.game} ${m.format} ${m.result}, sin salir de Tareas`
  })

  check('2D · Registro rápido en Pokémon TCG junto al largo; en VGC solo el largo', async () => {
    await start('overview')
    await visit('#/pokemon/tcg/partidas')
    await t.b.click({ css: 'main button', text: 'Nueva partida' })
    await t.b.find({ css: DIALOG })
    await t.b.click({ css: `${DIALOG} button`, label: 'Cerrar' })
    await closed()
    await t.b.click({ css: 'main button', text: 'Registro rápido' })
    await logGame('Rival de Pokémon')
    await t.b.find({ css: 'main li', text: '/Rival de Pokémon/' })
    await visit('#/pokemon/vgc/partidas')
    await t.b.find({ css: 'main button', text: 'Nueva partida' })
    assert.equal(await seen({ css: 'main button', text: 'Registro rápido' }), false)
    return 'los dos en TCG, uno en VGC'
  })

  const note = async (text, id) => {
    await t.b.fill({ css: `${DIALOG} textarea` }, text)
    if (id) await t.b.select({ css: `${DIALOG} select` }, id)
    await t.b.click({ css: `${DIALOG} button[type=submit]` })
  }
  check('2D · Una nota se añade al final, también de lo que otro dispositivo acaba de escribir', async () => {
    await start('overview')
    const p = rows('projects')[0]
    await add('Nota')
    // Written elsewhere with the form already open here.
    const before = `${p.notes}\nEscrito en otro dispositivo\n`
    p.notes = before
    await note('Primera nota', p.id)
    await t.b.find({ text: '/Nota añadida/' })
    assert.ok(p.notes.startsWith(before), 'se ha perdido lo anterior')
    assert.match(p.notes.slice(before.length), /^\n## Notas rápidas\n- .+ 20\d\d: Primera nota$/)
    await closed()
    const one = p.notes
    await add('Nota')
    await note('Segunda', p.id)
    await t.b.until('llega', () => p.notes !== one)
    assert.ok(p.notes.startsWith(`${one}\n- `) && p.notes.endsWith(': Segunda'))
    return 'dos notas seguidas, todo lo anterior intacto'
  })
  check('2D · Con la ficha abierta, la nota se ve y guardar la ficha después no la borra', async () => {
    await start('overview')
    const p = rows('projects')[0]
    await visit(`#/proyectos/${p.id}`)
    await add('Nota')
    assert.equal(await t.b.on({ css: `${DIALOG} select` }, (e) => e.value), p.id)
    await note('Nota desde la ficha')
    await closed()
    await at(`#/proyectos/${p.id}`)
    await t.b.fill({ label: 'Nombre del proyecto' }, 'Otro nombre')
    await t.b.click({ css: 'main button', text: 'Guardar' })
    await t.b.until('se guarda', () => p.title === 'Otro nombre')
    assert.match(p.notes, /: Nota desde la ficha$/)
    await t.b.sleep(300)
    // With something half-written there, it asks first.
    await t.b.fill({ label: 'Nombre del proyecto' }, 'A medias')
    await add('Nota')
    await note('Otra más')
    await t.b.click({ css: '[role=alertdialog] button', text: 'Seguir editando' })
    assert.equal(await t.b.on({ css: `${DIALOG} textarea` }, (e) => e.value), 'Otra más')
    assert.equal(await t.b.on({ label: 'Nombre del proyecto' }, (e) => e.value), 'A medias')
    assert.ok(!p.notes.includes('Otra más'))
    return 'la nota sigue tras guardar; con cambios a medias, pregunta'
  })
  check('2D · Una nota sin conexión queda «Pendiente de enviar» y llega después; rechazada, no se pierde', async () => {
    await start('overview')
    const p = rows('projects')[0]
    const before = p.notes
    await add('Nota')
    t.srv.api.mode = 'refuse'
    await note('Sin red', p.id)
    await t.b.find({ text: '/No se ha podido actualizar/' })
    assert.equal(await t.b.on({ css: `${DIALOG} textarea` }, (e) => e.value), 'Sin red')
    t.srv.api.mode = 'offline'
    await t.b.click({ css: `${DIALOG} button[type=submit]` })
    // Reading the latest version is tried a few times before giving up.
    await t.b.until('avisa de que está pendiente', () => seen({ text: PENDING }), 15_000)
    assert.equal(await seen({ text: '/Nota añadida/' }), false)
    assert.equal(p.notes, before)
    await online()
    await t.b.until('llega', () => p.notes.endsWith(': Sin red'))
    assert.ok(p.notes.startsWith(before))
    assert.equal(p.notes.split('Sin red').length, 2)
    return 'una sola vez, detrás de lo que había'
  })

  check('2D · El «+» recuerda la última opción y deja elegir otra con un toque', async () => {
    await start('overview')
    const first = () => t.b.js((d) => document.querySelector(`${d} .grid button`).textContent.trim(), DIALOG)
    await openAdd()
    assert.equal(await first(), 'Tarea')
    await t.b.click({ css: `${DIALOG} button`, text: 'Evento' })
    await t.b.escape()
    await closed()
    await view('overview')
    await openAdd()
    assert.equal(await first(), 'Evento')
    assert.equal(await t.b.count({ css: `${DIALOG} .grid button` }), 6)
    await t.b.click({ css: `${DIALOG} button`, text: 'Tarea' })
    await t.b.find({ ph: 'p. ej. Escribir al tutor' })
    await t.b.js(() => localStorage.setItem('ph-add-last', 'otra cosa'))
    await view('overview')
    await openAdd()
    assert.equal(await first(), 'Tarea')
    return 'Evento primero tras recargar'
  })
}
