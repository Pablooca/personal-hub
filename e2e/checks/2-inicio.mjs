/** The overview: what is late and what is for today come first, in short lists. */
import { randomUUID } from 'node:crypto'

export default (t) => {
  const { check, assert, start, view, rows, seen, box, today } = t
  check('2G · Inicio: lo atrasado y lo de hoy, arriba y sin desplazarse; «Ver más» enseña el resto', async () => {
    await start('overview')
    const day = (n) => new Intl.DateTimeFormat('en-CA').format(new Date(Date.now() + n * 86_400_000))
    const model = rows('project_tasks')[0]
    const task = (title, due_date, done = false) => ({ ...model, id: randomUUID(), title, due_date, start_date: null, status: done ? 'done' : 'todo', is_done: done })
    t.srv.api.db.project_tasks = [...[1, 2, 3, 4, 5, 6].map((n) => task(`Tarde ${n}`, day(-n))), task('Hecha hoy', today, true), ...[1, 2, 3, 4, 5, 6].map((n) => task(`Hoy ${n}`, today))]
    for (const k of ['events', 'run_plan', 'race_goals', 'study_assessments', 'tournaments', 'transactions']) t.srv.api.db[k] = []
    for (const p of rows('projects')) p.deadline = null
    await view('overview')
    const list = (word) => t.b.js((w) => [...document.querySelector('main section').querySelectorAll('li .truncate:first-child')].map((e) => e.textContent).filter((x) => x.includes(w)), word)
    assert.equal(await t.b.js(() => document.querySelector('main section h2').textContent), 'Mi día')
    await t.b.until('3 atrasadas', async () => (await list('Tarde')).length === 3)
    assert.ok(!(await list('oy')).includes('Hecha hoy'), 'lo hecho tapa lo pendiente')
    const nav = await box({ css: 'nav.fixed' })
    const first = await box({ css: 'main li', text: '/^Tarde/' })
    const now = await box({ css: 'main li', text: '/^Hoy 1/' })
    assert.ok(first.y < now.y && now.bottom <= nav.y, `${now.bottom} > ${nav.y}`)
    await t.b.click({ css: 'main button', text: 'Ver más (3)', nth: 0 })
    assert.equal((await list('Tarde')).length, 6)
    await t.b.click({ css: 'main button', text: '/^Ver más/', nth: 0 })
    // The counter is what the list shows.
    const shown = await t.b.js(() => {
      const ul = [...document.querySelectorAll('main section ul')].find((u) => u.innerText.includes('Hoy 1'))
      const all = [...ul.querySelectorAll('li')]
      return `${all.filter((e) => e.querySelector('.line-through')).length}/${all.length}`
    })
    assert.equal(await seen({ css: 'main .eyebrow', text: `Hoy · ${shown}` }), true, shown)
    assert.equal(await seen({ css: 'main *', text: new RegExp(`^Hoy${shown}6 pendientes`).toString() }), true, 'la cifra de abajo no cuadra')
    return `Atrasado en y=${Math.round(first.y)}, Hoy en y=${Math.round(now.y)} de 844; ${shown} en la lista y en el contador`
  })
}
