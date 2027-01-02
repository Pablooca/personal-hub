/** 2C: the search (⌘K). `t.b` (browser) and `t.srv` (fake server) only exist inside a check. */
export default (t) => {
  const { check, assert, start, view, at, dialogs, rows, seen, DIALOG } = t
  const openSearch = async () => {
    await t.b.js(() => dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true })))
    await t.b.find({ css: `${DIALOG} [role=combobox]` })
    await t.b.until('se puede escribir sin tocar nada más', () => t.b.js(() => document.activeElement?.getAttribute('role') === 'combobox'))
  }
  const ask = async (text) => {
    await openSearch()
    await t.b.fill({ css: `${DIALOG} [role=combobox]` }, text)
  }
  const OPTION = `${DIALOG} [role=option]`
  /** What is listed: [group, title, detail]. */
  const listed = () =>
    t.b.js(() => {
      let group = ''
      return [...document.querySelectorAll('#search-results [role=option]')].map((o) => {
        group = o.parentElement.querySelector('.eyebrow')?.textContent ?? group
        return [group, ...[...o.querySelectorAll('span span')].map((s) => s.textContent)]
      })
    })

  check('2C · Un término de una cheat sheet lleva a su sección, y Atrás vuelve', async () => {
    await start('finance')
    await ask('healthcheck')
    await t.b.find({ css: OPTION, text: '/Docker/' })
    const hit = (await listed()).find((r) => r[0] === 'Cheat Sheets' && r[2] === 'Docker')
    await t.b.click({ css: OPTION, text: `${hit[1]}Docker` })
    await at(/^#\/chuletas\/docker\/.+/)
    const id = decodeURIComponent((await t.hash()).split('/').at(-1))
    await t.b.until('la sección está a la vista', () => t.b.js((x) => {
      const r = document.getElementById(`cs-${x}`)?.getBoundingClientRect()
      return r && r.top >= 0 && r.top < innerHeight && document.getElementById(`cs-${x}`).textContent
    }, id))
    assert.equal(await dialogs(), 0)
    await t.b.back()
    await at('#/finanzas')
    return `«healthcheck» → Docker · ${hit[1]}`
  })

  check('2C · Un título exacto gana a las menciones en las cheat sheets', async () => {
    await start('overview')
    rows('project_tasks')[0].title = 'Healthcheck'
    await view('overview')
    await ask('HEALTHCHECK')
    await t.b.find({ css: OPTION, text: '/Docker/' })
    const list = await listed()
    assert.deepEqual(list[0].slice(0, 2), ['Tareas', 'Healthcheck'])
    return `${list.length} resultados, primero la tarea`
  })

  check('2C · «nuevo gasto» desde otra sección abre el formulario y guarda', async () => {
    await start('running')
    for (const q of ['compra', 'nuevo gasto']) {
      await ask(q)
      await t.b.find({ css: OPTION, text: '/^Nuevo gasto/' })
      if (q === 'compra') await t.b.escape()
    }
    assert.equal((await listed())[0][1], 'Nuevo gasto')
    await t.b.click({ css: OPTION, text: '/^Nuevo gasto/' })
    await t.b.fill({ css: `${DIALOG} [placeholder="0,00"]` }, '7,25')
    await t.b.fill({ css: `${DIALOG} [placeholder="Descripción"]` }, 'Desde la búsqueda')
    await t.b.click({ css: `${DIALOG} button[type=submit]` })
    const tx = await t.b.until('llega al servidor', () => rows('transactions').find((x) => x.concept === 'Desde la búsqueda'))
    assert.deepEqual([tx.type, tx.amount], ['expense', 7.25])
    await t.b.until('se cierra', async () => (await dialogs()) === 0)
    await at('#/running')
    return '7,25 € guardados sin salir de Running'
  })

  check('2C · Vacía: acciones y recientes antes que las secciones; los recientes aguantan recarga, borrados y JSON roto', async () => {
    await start('overview')
    const [p, q] = rows('projects')
    for (const x of [p, q]) {
      await ask(x.title)
      await t.b.until('sale el primero', async () => (await listed())[0]?.[1] === x.title)
      await t.b.click({ css: OPTION, nth: 0 })
      await at(`#/proyectos/${x.id}`)
    }
    await ask('healthcheck')
    await t.b.click({ css: OPTION, text: '/Docker/' })
    await at(/^#\/chuletas\/docker\//)
    const recents = async () => {
      await openSearch()
      await t.b.sleep(400)
      const all = await listed()
      await t.b.escape()
      assert.deepEqual([...new Set(all.map((r) => r[0]))].filter((g) => g !== 'Recientes'), ['Acciones', 'Ir a'])
      return all.filter((r) => r[0] === 'Recientes').map((r) => r[1])
    }
    await view('overview')
    const before = await recents()
    assert.deepEqual([before.length, ...before.slice(1)], [3, q.title, p.title])
    // One is deleted in another device.
    t.srv.api.db.projects = rows('projects').filter((x) => x.id !== q.id)
    await view('overview')
    await t.b.until('desaparece el borrado', async () => (await recents()).join() === [before[0], p.title].join())
    await t.b.js(() => localStorage.setItem('ph-search-recent', '{roto'))
    await view('overview')
    assert.deepEqual(await recents(), [])
    assert.equal(await seen({ text: '/Algo ha fallado/' }), false)
    return before.join(' · ')
  })

  check('2C · Atrás cierra el formulario abierto desde la búsqueda sin dejar pasos de más', async () => {
    for (const [q, field] of [['nueva tarea', '[placeholder="p. ej. Escribir al tutor"]'], ['nuevo gasto', '[placeholder="0,00"]'], ['registrar partida', '[aria-label="Mi lista"]']]) {
      await start('overview')
      await t.b.js(() => (location.hash = '#/finanzas'))
      await at('#/finanzas')
      await ask(q)
      await t.b.until('sale la primera', async () => (await listed())[0]?.[1].toLowerCase() === q)
      await t.b.click({ css: OPTION, nth: 0 })
      await t.b.find({ css: `${DIALOG} ${field}` })
      await t.b.sleep(300)
      await t.b.back()
      await t.b.until('se cierra', async () => (await dialogs()) === 0)
      await t.b.sleep(200)
      await at('#/finanzas')
      await t.b.back()
      await at('#/inicio')
    }
    return 'tarea, gasto y partida: Atrás cierra, Atrás vuelve a Inicio'
  })
}
