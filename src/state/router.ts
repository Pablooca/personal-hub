/**
 * The address bar and the Back button.
 *
 * Each page is one entry of the browser's history. Whatever is on top of it (a dialog, or changes not saved yet)
 * adds one more entry with the same page, so that Back takes away that and not the page. Here `layers` is what
 * is open and `depth` the entries above the page; `settle` makes them match.
 *
 * Going back in the history is asynchronous: what is asked meanwhile waits in `ops`. The screen doesn't wait.
 */
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { fullUrl, isView, pageUrl, parseRoute, type Route } from '../lib/route.ts'

export interface Layer {
  /** Back was pressed with this on top. `go` leaves the page; a dialog closes itself (or asks) instead. */
  back(go: () => void): void
  /** Dialogs say whether they are the last one; a page with changes is under all of them. */
  isTop?(): boolean
  /** Closing the tab would lose something. */
  dirty?(): boolean
}

type Win = Pick<Window, 'history' | 'location' | 'addEventListener' | 'setTimeout' | 'clearTimeout' | 'scrollTo' | 'scrollY'>
type Op = { kind: 'push' | 'replace' | 'up'; url: string }
/** `n` numbers the pages and `prev` is the address of the one before, to know if going up is going back. */
interface Entry {
  depth: number
  n: number
  prev: string | null
}

export type To = Pick<Route, 'view'> & Partial<Route>

export function createRouter(win: Win, initial: Route, onScroll: (y: number) => void = (y) => win.scrollTo(0, y)) {
  const saved = win.history.state as { ph?: Entry } | null
  const first = parseRoute(win.location.hash)
  let route = first ?? initial
  let at: Entry = saved?.ph ?? { depth: 0, n: 0, prev: null }
  let waiting: ReturnType<Win['setTimeout']> | null = null
  let planned = false
  const ops: Op[] = []
  const layers: Layer[] = []
  const listeners = new Set<() => void>()
  const scrolls = new Map<number, number>()

  const write = (kind: 'push' | 'replace', entry: Entry, url: string) => {
    at = entry
    try {
      win.history[kind === 'push' ? 'pushState' : 'replaceState']({ ph: entry }, '', url)
    } catch {
      /* Safari limits how many per second: the page works the same without that entry */
    }
  }
  const show = (next: Route) => {
    route = next
    listeners.forEach((l) => l())
  }

  const arrived = () => {
    if (waiting !== null) win.clearTimeout(waiting)
    waiting = null
  }
  /** Moves without anybody having pressed Back. */
  const jump = (n: number) => {
    waiting = win.setTimeout(() => {
      // It never came: what the browser says is where we are.
      arrived()
      at = (win.history.state as { ph?: Entry } | null)?.ph ?? { ...at, depth: 0 }
      plan()
    }, 1000)
    win.history.go(n)
  }

  function settle() {
    planned = false
    while (waiting === null) {
      const op = ops[0]
      if (op) {
        if (at.depth) return jump(-at.depth)
        ops.shift()
        if (op.kind === 'replace') write('replace', at, op.url)
        else if (op.kind === 'up' && at.prev === op.url) return jump(-1)
        else if (win.location.hash !== op.url) write('push', { depth: 0, n: at.n + 1, prev: win.location.hash }, op.url)
        continue
      }
      if (layers.length < at.depth) return jump(layers.length - at.depth)
      const url = layers.length ? fullUrl(route) : pageUrl(route)
      if (layers.length > at.depth) write('push', { ...at, depth: at.depth + 1 }, url)
      else {
        // An address that isn't ours may be Supabase's, which still has to read it.
        const hash = win.location.hash
        if (hash !== url && (!hash || hash.startsWith('#/'))) write('replace', at, url)
        return
      }
    }
  }
  /** After React has closed and opened what it had to. */
  function plan() {
    if (planned) return
    planned = true
    win.setTimeout(settle, 0)
  }

  function navigate(to: To, { replace = false } = {}) {
    const next: Route = { view: to.view, parts: to.parts ?? [], ver: to.ver ?? null }
    if (pageUrl(next) !== pageUrl(route)) {
      ops.push({ kind: replace ? 'replace' : 'push', url: pageUrl(next) })
      if (!replace) {
        scrolls.set(at.n, win.scrollY)
        onScroll(0)
      }
    }
    show(next)
    plan()
  }

  /** To the page that contains this one: it is going back if that is where we came from. */
  function up(to: To) {
    const next: Route = { view: to.view, parts: to.parts ?? [], ver: null }
    const url = pageUrl(next)
    if (url === pageUrl(route)) return
    ops.push({ kind: 'up', url })
    show(next)
    onScroll(at.prev === url ? (scrolls.get(at.n - 1) ?? 0) : 0)
    plan()
  }

  win.addEventListener('popstate', () => {
    const entry = (win.history.state as { ph?: Entry } | null)?.ph
    if (waiting !== null) {
      arrived()
      at = entry ?? { ...at, depth: 0 }
      return settle()
    }
    const target = parseRoute(win.location.hash) ?? route
    const same = pageUrl(target) === pageUrl(route)
    const from = at.n
    // Without our mark: a link, or an address typed by hand.
    at = entry ?? { depth: 0, n: at.n + 1, prev: pageUrl(route) }
    if (!entry) write('replace', at, win.location.hash.startsWith('#/') ? win.location.hash : pageUrl(route))

    if (!layers.length) {
      if (!same) {
        scrolls.set(from, win.scrollY)
        show(target)
        onScroll(scrolls.get(at.n) ?? 0)
      } else if (!entry && target.ver) show(target)
      return plan()
    }
    const top = layers.find((l) => l.isTop?.()) ?? layers[0]
    if (!same) {
      // Further than what is open: stay here until it is closed.
      write('push', { depth: 0, n: at.n + 1, prev: pageUrl(target) }, pageUrl(route))
      top.back(() => navigate(target))
    } else {
      const prev = at.prev ? parseRoute(at.prev) : null
      top.back(() => up(prev ?? { view: route.parts.length ? route.view : 'overview' }))
    }
    plan()
  })
  win.addEventListener('beforeunload', (e) => layers.some((l) => l.dirty?.()) && e.preventDefault())

  return {
    get: () => route,
    subscribe(l: () => void) {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    navigate,
    up,
    /** Something on top of the page; returns how to take it away. */
    add(layer: Layer) {
      layers.push(layer)
      plan()
      return () => {
        layers.splice(layers.indexOf(layer), 1)
        plan()
      }
    },
    start() {
      // Marks the page it opens on, whatever its address says.
      if (!saved?.ph) write('replace', at, win.location.hash || pageUrl(route))
      plan()
    },
  }
}
export type Router = ReturnType<typeof createRouter>

const VIEW_KEY = 'ph-view'
/** Where it was left, when the address doesn't say. */
const lastView = (): Route => {
  let view: string | null = null
  try {
    view = localStorage.getItem(VIEW_KEY)
  } catch {
    /* private mode */
  }
  return { view: isView(view) ? view : 'overview', parts: [], ver: null }
}

/** What is shown after going back may take a moment to be as tall as it was. */
let scrolling = 0
function scrollSoon(y: number) {
  const mine = ++scrolling
  if (!y) return window.scrollTo({ top: 0 })
  const end = performance.now() + 800
  const tick = () => {
    if (mine !== scrolling) return
    window.scrollTo({ top: y })
    if (Math.abs(window.scrollY - y) > 2 && performance.now() < end) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

let one: Router | null = null
export function router(): Router {
  if (!one) {
    history.scrollRestoration = 'manual'
    one = createRouter(window, lastView(), scrollSoon)
    one.subscribe(() => {
      try {
        localStorage.setItem(VIEW_KEY, one!.get().view)
      } catch {
        /* private mode */
      }
    })
    one.start()
  }
  return one
}

export const useRoute = () => useSyncExternalStore(router().subscribe, router().get)

/** While `on`, Back is for this and not for the page. */
export function useLayer(on: boolean, layer: Layer) {
  const last = useRef(layer)
  last.current = layer
  useEffect(() => (on ? router().add({ back: (go) => last.current.back(go), isTop: () => last.current.isTop?.() ?? false, dirty: () => last.current.dirty?.() ?? false }) : undefined), [on])
}
