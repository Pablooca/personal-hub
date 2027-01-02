/**
 * Address of each place of the app: `#/proyectos/<id>`, `#/pokemon/tcg/torneos/<id>`, `#/tareas?ver=tarea:<id>`.
 * It goes after the «#» because GitHub Pages only has index.html: whatever follows never reaches the server,
 * so reloading or opening a link can't give a 404. Pure.
 */
import type { Target } from './agenda'

const VIEWS = {
  overview: 'inicio', daily: 'plan-diario', languages: 'idiomas', calendar: 'calendario', projects: 'proyectos', tasks: 'tareas', studies: 'estudios',
  finance: 'finanzas', running: 'running', health: 'salud', pokemon: 'pokemon', birmingham: 'birmingham', cheatsheets: 'chuletas',
} as const
export type RouteView = keyof typeof VIEWS

/** Words of the inner parts. Anything else (ids) is written as it is. */
const WORDS: Record<string, string> = {
  new: 'nuevo', program: 'programa', subject: 'asignatura', subjects: 'asignaturas', plan: 'plan',
  calculator: 'calculadora', tournaments: 'torneos', matches: 'partidas', library: 'mazos', collection: 'coleccion', stats: 'estadisticas',
  weight: 'peso', sleep: 'sueno', steps: 'pasos',
  ready: 'preparacion', runs: 'entrenamientos', evolution: 'evolucion', estimate: 'estimador',
  syllabus: 'temario', workshop: 'taller', exams: 'examenes',
  today: 'hoy', log: 'registro', archetype: 'arquetipo', training: 'entreno', replays: 'replays', day2: 'day-2', impact: 'impacto', blueprints: 'fichas', meta: 'metajuego',
}
const KINDS: Partial<Record<Target['kind'], string>> = {
  event: 'evento', task: 'tarea', tx: 'movimiento', run: 'entreno', session: 'sesion', goal: 'carrera', bill: 'cobro', deck: 'mazo', team: 'equipo', card: 'carta', match: 'partida',
}
const flip = <K extends string>(o: Partial<Record<K, string>>) => new Map(Object.entries(o).map(([k, v]) => [v as string, k as K]))
const VIEW_OF = flip(VIEWS)
const WORD_OF = flip(WORDS)
const KIND_OF = flip(KINDS)

export interface Route {
  view: RouteView
  /** Tab, kind of page and id, in the order of each section. */
  parts: string[]
  /** What is open in a dialog on top. */
  ver: Target | null
}

export const isView = (v: unknown): v is RouteView => typeof v === 'string' && Object.hasOwn(VIEWS, v)

/** The page alone, without what is open on top of it. */
export const pageUrl = (r: Pick<Route, 'view' | 'parts'>) =>
  `#/${[VIEWS[r.view], ...r.parts.map((p) => (Object.hasOwn(WORDS, p) ? WORDS[p] : encodeURIComponent(p)))].join('/')}`

export const fullUrl = (r: Route) => {
  const kind = r.ver && KINDS[r.ver.kind]
  return pageUrl(r) + (kind ? `?ver=${kind}:${encodeURIComponent(r.ver!.id)}` : '')
}

const decode = (s: string) => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

/** null = not an address of the app (empty, or what Supabase adds when signing in). */
export function parseRoute(hash: string): Route | null {
  if (!hash.startsWith('#/')) return null
  const [path, query = ''] = hash.slice(2).split('?')
  const [first, ...rest] = path.split('/').filter(Boolean)
  const view = VIEW_OF.get(first ?? '')
  if (!view) return null
  const [, slug, id] = /(?:^|&)ver=([a-z]+):([^&]+)/.exec(query) ?? []
  const kind = slug ? KIND_OF.get(slug) : undefined
  return { view, parts: rest.map((p) => WORD_OF.get(p) ?? decode(p)), ver: kind ? { kind, id: decode(id) } : null }
}
