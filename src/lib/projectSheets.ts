/** Which cheat sheets matter for a project, from what it already says about itself, and the items of a checklist. Pure. */
import { parseSheet, type Section } from '../data/cheatsheets/parse.ts'
import { parseDescription, parseNotes } from './projectText.ts'
import type { Project } from './types'

/** Every sheet with its full title. The sheets themselves are heavy; a test keeps them equal. */
export const SHEET_TITLES: Record<string, string> = {
  python: 'Python', java: 'Java', c: 'C', sql: 'SQL', bash: 'Bash', cython: 'Cython', cuda: 'CUDA', git: 'Git', docker: 'Docker', actions: 'GitHub Actions',
  build: 'Build y dependencias', testing: 'Testing, profiling y debugging', patterns: 'Patrones de diseño', architecture: 'Arquitectura', 'data-engineering': 'Ingeniería de datos',
  'recipes-python': 'Recetas de Python', 'recipes-java': 'Recetas de Java', 'recipes-native': 'Recetas de C, Cython y CUDA', 'recipes-data': 'Recetas de SQL y datos', 'recipes-sports': 'Recetas de analítica deportiva',
  kickoff: 'Project Kickoff', review: 'Revisión de PR', production: 'Production Readiness', 'github-portfolio-standards': 'Presentación de repositorios', templates: 'Repositorios plantilla',
}
/** Sheets whose items can be ticked. */
export const CHECKLISTS = ['kickoff', 'review', 'production', 'github-portfolio-standards', 'templates']

export interface SheetRef {
  sheet: string
  /** Title of a section, when it points to one. */
  section: string | null
}

/** What `open({ kind: 'sheet' })` takes. */
export const sheetTarget = (r: SheetRef) => (r.section ? `${r.sheet}/${parseSheet(`## ${r.section}`)[0].id}` : r.sheet)

const ID_OF = new Map(Object.entries(SHEET_TITLES).map(([id, title]) => [title, id]))

/** Sections the notes point to: the «- Docker > Imágenes» lines the roadmap writes under «Secciones del hub». */
export function citedSheets(notes: string): SheetRef[] {
  const lines = parseNotes(notes).sections.filter((s) => /cheat ?sheets/i.test(s.title)).flatMap((s) => s.lines)
  return lines.flatMap((line) => {
    const [, title, section] = /^[-*]\s+(.+?)(?:\s+>\s+(.+))?$/.exec(line.trim()) ?? []
    const sheet = ID_OF.get(title ?? '')
    return sheet ? [{ sheet, section: section ?? null }] : []
  })
}

/** Technologies as they are written in a title, a tag or a stack (without accents or capitals). */
const WORDS: [sheet: string, words: RegExp][] = [
  ['python', /python|pandas|polars|numpy|pydantic|pytorch|fastapi|django|flask/],
  ['java', /java|spring|maven|junit/],
  ['sql', /sql|postgres(ql)?|sqlite|mysql|duckdb|supabase/],
  ['bash', /bash|shell/],
  ['cython', /cython/],
  ['cuda', /cuda|gpus?/],
  ['docker', /docker|docker-compose|kubernetes/],
  ['actions', /github actions|ci\/cd/],
  ['build', /cmake|ninja|gradle/],
  ['testing', /pytest|junit|valgrind|libfuzzer|benchmark/],
  ['architecture', /hexagonal|microservicios?|arquitectura/],
  ['data-engineering', /kafka|dagster|airflow|dbt|spark|etl|pipelines?|ingesta/],
]
const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Sheets of the technologies named in the title, the description and the facts at the top of the notes. */
export function matchedSheets(p: Pick<Project, 'title' | 'description' | 'notes'>): SheetRef[] {
  const facts = parseNotes(p.notes).meta.filter(([k]) => k !== 'Repositorio' && k !== 'Plantilla').map(([, v]) => v)
  const text = fold([p.title, p.description, ...facts].join('\n'))
  const found = WORDS.filter(([, w]) => new RegExp(`(?<![a-z0-9])(?:${w.source})(?![a-z0-9])`).test(text)).map(([sheet]) => sheet)
  // «C» is only the language when it stands alone: a tag, or an entry of the stack.
  const alone = [...parseDescription(p.description).tags, ...facts.flatMap((f) => f.split(','))].map((x) => x.trim())
  if (alone.some((x) => /^C(\d\d)?$/.test(x))) found.push('c')
  return Object.keys(SHEET_TITLES).filter((s) => found.includes(s)).map((sheet) => ({ sheet, section: null }))
}

/** Is it about code? Only then do its checklists (kickoff, review…) make sense. */
export const isSoftware = (p: Pick<Project, 'repo_url' | 'area'>, refs: readonly SheetRef[]) => Boolean(p.repo_url) || p.area === 'engineering' || refs.length > 0

/** Only these become links. */
export const isHttps = (url: string | null | undefined): url is string => /^https:\/\/[^\s/]\S*$/i.test(url ?? '')

// ------------------------------------------------------------- checklists
export const itemId = (section: string, item: string) => `${section}/${item}`
export const itemsOf = (s: Section) => s.blocks.flatMap((b) => (b.type === 'check' ? b.items : []))
/** Ids of every item that can be ticked in a sheet. */
export const checkIds = (sections: readonly Section[]) => sections.flatMap((s) => itemsOf(s).map((i) => itemId(s.id, i)))

const CHOICE_KEY = 'ph-checklist-project'
/** Project whose ticks each sheet shows, by sheet: the last choice made on this device. */
export function checklistChoice(sheetId: string): string | null {
  try {
    const id = (JSON.parse(localStorage.getItem(CHOICE_KEY) ?? '{}') as Record<string, unknown>)[sheetId]
    return typeof id === 'string' ? id : null
  } catch {
    return null
  }
}
export function chooseChecklist(sheetId: string, projectId: string | null) {
  try {
    let all: Record<string, unknown> = {}
    try {
      all = JSON.parse(localStorage.getItem(CHOICE_KEY) ?? '{}') as Record<string, unknown>
    } catch {
      /* unreadable: start again */
    }
    localStorage.setItem(CHOICE_KEY, JSON.stringify({ ...all, [sheetId]: projectId }))
  } catch {
    /* ignore */
  }
}
