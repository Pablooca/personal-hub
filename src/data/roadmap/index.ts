import { newTask } from '../../lib/tasks.ts'
import type { NewRow } from '../../lib/types.ts'
import { C_PROJECTS } from './c.ts'
import { JAVA_PROJECTS } from './java.ts'
import { PYTHON_PROJECTS } from './python.ts'
import { REVIEW_PROJECTS as REVIEW } from './review.ts'
import { plain, ticket } from './sync.ts'
import { PREVIOUS } from './previous.ts'
import { DOWNLOADS, SHOWCASE } from './publish.ts'
import { PHASES, REVIEW_LEVEL, type RoadmapProject } from './types.ts'

export { DOMAINS, LEVELS, PHASES, PHASE_LABELS, REVIEW_LEVEL, type RoadmapProject } from './types.ts'

/** Each project with its download links, whether it goes on the website and CV, and the fingerprints of its earlier texts. */
const withPrevious = (list: RoadmapProject[]) =>
  list.map((p) => ({ ...p, downloads: DOWNLOADS[p.id] ?? [], showcase: SHOWCASE.has(p.id), previous: [...(p.previous ?? []), ...(PREVIOUS[p.id] ?? [])] }))

/** Nine portfolio projects on sports data: three levels in each of the three languages. */
export const PORTFOLIO: RoadmapProject[] = withPrevious([...PYTHON_PROJECTS, ...JAVA_PROJECTS, ...C_PROJECTS])
/** University-level refreshers of C, to do before the portfolio, and then the portfolio. */
export const REVIEW_PROJECTS: RoadmapProject[] = withPrevious(REVIEW)
export const ROADMAP: RoadmapProject[] = [...REVIEW_PROJECTS, ...PORTFOLIO]

/** Full titles of the sheets the projects point to. Kept here so this doesn't load their content. */
export const SHEET_TITLES: Record<string, string> = {
  python: 'Python',
  java: 'Java',
  c: 'C',
  sql: 'SQL',
  cuda: 'CUDA',
  docker: 'Docker',
  actions: 'GitHub Actions',
  build: 'Build y dependencias',
  testing: 'Testing, profiling y debugging',
  patterns: 'Patrones de diseño',
  architecture: 'Arquitectura',
  'recipes-python': 'Recetas de Python',
  'recipes-java': 'Recetas de Java',
  'recipes-native': 'Recetas de C, Cython y CUDA',
  'recipes-data': 'Recetas de SQL y datos',
  cython: 'Cython',
  'data-engineering': 'Ingeniería de datos',
  'recipes-sports': 'Recetas de analítica deportiva',
  kickoff: 'Project Kickoff',
  production: 'Production Readiness',
}

/**
 * The technical notes of the project, in Markdown: a few «Key: value» lines, then «## » sections in the
 * order they are needed (the app shows the data in a card of its own and each section folded).
 */
export function projectNotes(p: RoadmapProject): string {
  const start = p.template
    ? [`gh repo create ${p.id} --public --clone --template Pablooca/${p.template}`]
    : [`mkdir ${p.id} && cd ${p.id} && git init`, `gh repo create ${p.id} --public --source .`]
  return [
    `Lenguaje: ${p.language}`,
    `Nivel: ${p.level}`,
    `Dominio: ${p.domain}`,
    `Stack: ${p.stack.join(', ')}`,
    `Plantilla: ${p.template ?? 'ninguna (repositorio vacío)'}`,
    `Repositorio: público en GitHub (github.com/Pablooca/${p.id})`,
    p.showcase ? 'Escaparate: SÍ, va también en la web personal y en el CV' : 'Escaparate: no, solo GitHub (no va en la web ni en el CV)',
    '',
    '## Cómo abordarlo, paso a paso',
    ...p.approach.map((step, i) => `${i + 1}. ${step}`),
    '',
    '## Empezar',
    ...start,
    ...(p.templateNote ? ['', p.templateNote] : []),
    '',
    '## Datos',
    p.data,
    '',
    '## Descargar los datos',
    ...(p.downloads?.length ? p.downloads.map(([label, url]) => `- ${label}: ${url}`) : ['- No hace falta descargar nada.']),
    '',
    '## Arquitectura',
    p.architecture,
    '',
    '## Patrones',
    ...p.patterns.map(([name, use]) => `- ${name}: ${use}`),
    '',
    '## Glosario',
    ...p.glossary.map(([term, meaning]) => `- ${term}: ${meaning}`),
    '',
    '## Criterios de aceptación',
    ...p.done.map((d) => `- [ ] ${d}`),
    ...(p.cv && p.showcase ? ['- [ ] Checklist «Presentación de repositorios > Listo para el CV y la web» completa'] : []),
    '',
    '## Repositorio público',
    '- Es público desde el primer commit: nunca subas .env, claves, tokens ni los datos descargados. Pon data/ y .env en .gitignore antes del primer git add.',
    '- README cuidado desde el principio: qué hace, cómo instalarlo y ejecutarlo, y de dónde salen los datos con su licencia.',
    ...(p.showcase ? ['- Este va en la web y en el CV: cuida además la demo, las capturas y las cifras medidas (ver «Para el CV»).'] : []),
    '',
    '## Secciones del hub (Cheat Sheets)',
    ...p.hub.map(([sheet, section]) => `- ${SHEET_TITLES[sheet]} > ${section}`),
    ...(p.cv && p.showcase
      ? [
          '',
          '## Para el CV (cambia los corchetes por tus medidas)',
          ...p.cv.map((line) => `- ${line}`),
          '',
          '## Tarjeta para la web',
          `- Título: ${p.title}`,
          `- Resumen: ${p.summary}`,
          `- Stack: ${p.stack.join(', ')}`,
          '- Enlaces: repositorio y demo',
        ]
      : []),
  ].join('\n')
}

/** Description: a line of tags, then what it is and why it is worth doing, under headings in capitals. */
export const projectDescription = (p: RoadmapProject) =>
  plain([[p.domain, p.language, p.level, 'Repositorio público', ...(p.showcase ? ['★ Web y CV'] : [])].join(' · '), '', 'QUÉ ES', p.summary, '', 'POR QUÉ HACERLO', p.value].join('\n'))

export function projectRow(p: RoadmapProject): NewRow<'projects'> {
  return {
    title: p.title,
    area: 'engineering',
    status: 'backlog',
    progress: 0,
    // Refreshers go first in the backlog.
    priority: p.level === REVIEW_LEVEL ? 'high' : 'medium',
    description: projectDescription(p),
    start_date: null,
    deadline: null,
    repo_url: null,
    notes: projectNotes(p),
    pinned_at: null,
  }
}

/** One task per step, in order, with the phase in front of the title. */
export const projectTasks = (p: RoadmapProject, projectId: string): NewRow<'project_tasks'>[] =>
  PHASES.flatMap((phase) =>
    p.tasks[phase].map((t) => {
      const { title, description } = ticket(p, phase, t)
      return newTask(title, { projectId }, 'todo', null, { description })
    }),
  )
