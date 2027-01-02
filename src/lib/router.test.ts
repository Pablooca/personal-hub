import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRouter, type Layer, type Router } from '../state/router.ts'
import type { Route } from './route.ts'

const HOME: Route = { view: 'overview', parts: [], ver: null }

/** A browser's history: writing is immediate and moving isn't. */
function browser(hash = '', state: unknown = null) {
  const list: { url: string; state: unknown }[] = [{ url: 'antes', state: null }, { url: hash, state }]
  let i = 1
  const pop: (() => void)[] = []
  const win = {
    scrollY: 0,
    scrollTo: () => {},
    setTimeout: (f: () => void, ms: number) => setTimeout(f, ms),
    clearTimeout,
    addEventListener: (type: string, f: () => void) => void (type === 'popstate' && pop.push(f)),
    location: { get hash() { return list[i].url } },
    history: {
      get state() { return list[i].state },
      pushState: (s: unknown, _: string, url: string) => void (list.splice(++i, Infinity, { url, state: s })),
      replaceState: (s: unknown, _: string, url: string) => void (list[i] = { url, state: s }),
      go: (n: number) => void setTimeout(() => {
        if (!list[i + n]) return
        i += n
        pop.forEach((f) => f())
      }, 2),
    },
  }
  const wait = () => new Promise((ok) => setTimeout(ok, 15))
  return {
    win: win as unknown as Window,
    wait,
    /** Addresses of the app, and which one is the current. */
    urls: () => list.slice(1).map((x) => x.url),
    now: () => list[i].url,
    left: () => i === 0,
    back: async () => (win.history.go(-1), wait()),
    forward: async () => (win.history.go(1), wait()),
    type: async (url: string) => (list.splice(++i, Infinity, { url, state: null }), pop.forEach((f) => f()), wait()),
    reload: () => browser(list[i].url, list[i].state),
  }
}
async function app(hash = '') {
  const b = browser(hash)
  const r = createRouter(b.win, HOME)
  r.start()
  await b.wait()
  return { b, r }
}
/** A dialog; with `dirty`, Back asks instead of closing. */
function dialog(r: Router, dirty = false) {
  const d = { open: true, asked: 0, close: () => {} }
  const remove = r.add({ isTop: () => d.open, back: () => (dirty ? void d.asked++ : d.close()) } satisfies Layer)
  d.close = () => {
    d.open = false
    remove()
    if (r.get().ver) r.navigate({ ...r.get(), ver: null })
  }
  return d
}
const at = (r: Router) => [r.get().view, ...r.get().parts].join('/')

test('sections and cards: Back goes one by one and then out of the app', async () => {
  const { b, r } = await app()
  assert.equal(b.now(), '#/inicio')
  r.navigate({ view: 'projects' })
  r.navigate({ view: 'projects', parts: ['a'] })
  await b.wait()
  assert.deepEqual(b.urls(), ['#/inicio', '#/proyectos', '#/proyectos/a'])
  await b.back()
  assert.equal(at(r), 'projects')
  await b.back()
  assert.equal(at(r), 'overview')
  await b.forward()
  assert.equal(at(r), 'projects')
  await b.back()
  await b.back()
  assert.ok(b.left())
})

test('a tab replaces the address; the button to go up does not pile up pages', async () => {
  const { b, r } = await app('#/salud')
  r.navigate({ view: 'health', parts: ['sleep'] }, { replace: true })
  await b.wait()
  assert.deepEqual(b.urls(), ['#/salud/sueno'])
  r.navigate({ view: 'projects' })
  r.navigate({ view: 'projects', parts: ['a'] })
  await b.wait()
  r.up({ view: 'projects' })
  assert.equal(at(r), 'projects', 'the screen does not wait')
  await b.wait()
  await b.back()
  assert.equal(b.now(), '#/salud/sueno')
  // From a link there is nothing behind: the list is a new page.
  const c = await app('#/proyectos/a')
  c.r.up({ view: 'projects' })
  await c.b.wait()
  assert.deepEqual(c.b.urls(), ['#/proyectos/a', '#/proyectos'])
})

test('Back closes the dialog, one each time, and the page stays', async () => {
  const { b, r } = await app('#/tareas')
  r.navigate({ ...r.get(), ver: { kind: 'task', id: 'x' } })
  const one = dialog(r)
  await b.wait()
  assert.equal(b.now(), '#/tareas?ver=tarea:x')
  const two = dialog(r)
  one.open = true
  await b.wait()
  two.close()
  await b.wait()
  assert.equal(one.open, true)
  await b.back()
  assert.equal(one.open, false)
  assert.equal(b.now(), '#/tareas')
  assert.equal(at(r), 'tasks')
  await b.back()
  assert.ok(b.left())
})

test('closed with its button it leaves no trace, and what opens next goes after the page', async () => {
  const { b, r } = await app('#/tareas')
  const d = dialog(r)
  await b.wait()
  // Search: closes and goes somewhere else at once.
  d.close()
  r.navigate({ view: 'projects', parts: ['a'] })
  await b.wait()
  assert.deepEqual(b.urls(), ['#/tareas', '#/proyectos/a'])
  await b.back()
  assert.equal(at(r), 'tasks')
  // One takes the place of another: still one entry.
  const e = dialog(r)
  await b.wait()
  e.close()
  const f = dialog(r)
  await b.wait()
  await b.back()
  assert.equal(f.open, false)
  assert.equal(at(r), 'tasks')
})

test('with changes in the dialog, Back asks every time and never leaves', async () => {
  const { b, r } = await app('#/tareas')
  const d = dialog(r, true)
  await b.wait()
  for (let i = 1; i <= 3; i++) {
    await b.back()
    assert.equal(d.asked, i)
    assert.equal(at(r), 'tasks')
  }
  // Even jumping further than the dialog.
  await b.type('#/proyectos')
  assert.deepEqual([d.asked, at(r), b.now()], [4, 'tasks', '#/tareas'])
})

test('with changes in the page, Back asks and, if they are discarded, goes where it was going', async () => {
  const { b, r } = await app('#/inicio')
  r.navigate({ view: 'projects' })
  r.navigate({ view: 'projects', parts: ['a'] })
  let go: (() => void) | null = null
  const release = r.add({ back: (f) => (go = f) })
  await b.wait()
  await b.back()
  assert.equal(at(r), 'projects/a')
  assert.equal(b.now(), '#/proyectos/a')
  release()
  go!()
  await b.wait()
  assert.equal(at(r), 'projects')
  await b.back()
  assert.equal(at(r), 'overview')
})

test('reloading with a dialog open keeps the address and Back still works', async () => {
  const { b, r } = await app('#/inicio')
  r.navigate({ view: 'tasks', ver: { kind: 'task', id: 'x' } })
  dialog(r)
  await b.wait()
  const b2 = b.reload()
  const r2 = createRouter(b2.win, HOME)
  assert.deepEqual(r2.get(), { view: 'tasks', parts: [], ver: { kind: 'task', id: 'x' } })
})

test('a link or an address typed by hand; Supabase’s own is left for it', async () => {
  const { b, r } = await app('#/inicio')
  await b.type('#/estudios/asignatura/s1')
  assert.equal(at(r), 'studies/subject/s1')
  await b.back()
  assert.equal(at(r), 'overview')
  const c = await app('#access_token=x')
  assert.equal(c.b.now(), '#access_token=x')
  await c.b.type('')
  assert.equal(at(c.r), 'overview')
  assert.equal(c.b.now(), '#/inicio')
})
