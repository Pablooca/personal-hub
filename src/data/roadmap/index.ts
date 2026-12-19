import { newTask } from '../../lib/tasks.ts'
import type { NewRow } from '../../lib/types.ts'
import { C_PROJECTS } from './c.ts'
import { JAVA_PROJECTS } from './java.ts'
import { PYTHON_PROJECTS } from './python.ts'
import { REVIEW_PROJECTS as REVIEW } from './review.ts'
import { plain, ticket } from './sync.ts'
import { PREVIOUS } from './previous.ts'
import { PHASES, REVIEW_LEVEL, type RoadmapProject } from './types.ts'

export { DOMAINS, LEVELS, PHASES, PHASE_LABELS, REVIEW_LEVEL, type RoadmapProject } from './types.ts'

/** Each project with the fingerprints of its earlier description and notes. */
const withPrevious = (list: RoadmapProject[]) => list.map((p) => ({ ...p, previous: [...(p.previous ?? []), ...(PREVIOUS[p.id] ?? [])] }))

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

/** The technical notes of the project: everything that isn't a task, in Markdown. */
export function projectNotes(p: RoadmapProject): string {
  return [
    `Lenguaje: ${p.language}`,
    `Nivel: ${p.level}`,
    `Dominio: ${p.domain}`,
    `Stack: ${p.stack.join(', ')}`,
    ...(p.template
      ? [`Plantilla: ${p.template}`, '', '## Empezar', `gh repo create ${p.id} --private --clone --template Pablooca/${p.template}`, ...(p.templateNote ? ['', p.templateNote] : [])]
      : ['', '## Empezar', `mkdir ${p.id} && cd ${p.id} && git init`, `gh repo create ${p.id} --private --source .`, ...(p.templateNote ? ['', p.templateNote] : [])]),
    '',
    '## Cómo abordarlo, paso a paso',
    ...p.approach.map((step, i) => `${i + 1}. ${step}`),
    '',
    '## Datos',
    p.data,
    '',
    '## Arquitectura',
    p.architecture,
    '',
    '## Glosario',
    ...p.glossary.map(([term, meaning]) => `- ${term}: ${meaning}`),
    '',
    '## Patrones',
    ...p.patterns.map(([name, use]) => `- ${name}: ${use}`),
    '',
    '## Secciones del hub (Cheat Sheets)',
    ...p.hub.map(([sheet, section]) => `- ${SHEET_TITLES[sheet]} > ${section}`),
    '',
    '## Criterios de aceptación',
    ...p.done.map((d) => `- [ ] ${d}`),
    ...(p.cv
      ? [
          '- [ ] Checklist «Presentación de repositorios > Listo para el CV y la web» completa',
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

export function projectRow(p: RoadmapProject): NewRow<'projects'> {
  return {
    title: p.title,
    area: 'engineering',
    status: 'backlog',
    progress: 0,
    // Refreshers go first in the backlog.
    priority: p.level === REVIEW_LEVEL ? 'high' : 'medium',
    description: plain(`${p.domain} · ${p.language} · ${p.level}. ${p.summary}\n\n${p.value}`),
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
