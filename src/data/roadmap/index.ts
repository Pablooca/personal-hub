import { newTask } from '../../lib/tasks.ts'
import type { NewRow } from '../../lib/types.ts'
import { C_PROJECTS } from './c.ts'
import { JAVA_PROJECTS } from './java.ts'
import { PYTHON_PROJECTS } from './python.ts'
import { plain, ticket } from './sync.ts'
import { PHASES, PHASE_LABELS, type RoadmapProject } from './types.ts'

export { LEVELS, PHASES, PHASE_LABELS, type RoadmapProject } from './types.ts'

/** Nine practice projects: three levels in each of the three languages. */
export const ROADMAP: RoadmapProject[] = [...PYTHON_PROJECTS, ...JAVA_PROJECTS, ...C_PROJECTS]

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
  kickoff: 'Project Kickoff',
  production: 'Production Readiness',
}

/** The technical notes of the project: everything that isn't a task, in Markdown. */
export function projectNotes(p: RoadmapProject): string {
  return [
    `Lenguaje: ${p.language}`,
    `Nivel: ${p.level}`,
    `Stack: ${p.stack.join(', ')}`,
    `Plantilla: ${p.template}`,
    '',
    '## Empezar',
    `gh repo create ${p.id} --private --clone --template Pablooca/${p.template}`,
    ...(p.templateNote ? ['', p.templateNote] : []),
    '',
    '## Arquitectura',
    p.architecture,
    '',
    '## Patrones',
    ...p.patterns.map(([name, use]) => `- ${name}: ${use}`),
    '',
    '## Secciones del hub (Cheat Sheets)',
    ...p.hub.map(([sheet, section]) => `- ${SHEET_TITLES[sheet]} > ${section}`),
    '',
    '## Criterios de aceptación',
    ...p.done.map((d) => `- [ ] ${d}`),
  ].join('\n')
}

export function projectRow(p: RoadmapProject): NewRow<'projects'> {
  return {
    title: p.title,
    area: 'engineering',
    status: 'backlog',
    progress: 0,
    priority: 'medium',
    description: plain(`${p.language} · ${p.level}. ${p.summary}\n\n${p.value}`),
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
      const { title, description } = Array.isArray(t) ? { title: plain(`${PHASE_LABELS[phase]}: ${t[0]}`), description: plain(t[1] ?? '') } : ticket(p, phase, t)
      return newTask(title, { projectId }, 'todo', null, { description })
    }),
  )
