export const LEVELS = ['Básico', 'Intermedio', 'Avanzado'] as const
export type Level = (typeof LEVELS)[number]

export const PHASES = ['setup', 'core', 'testing', 'delivery'] as const
export type Phase = (typeof PHASES)[number]

/** Prefix of each task title, so the phase is visible on the Kanban too. */
export const PHASE_LABELS: Record<Phase, string> = {
  setup: 'Setup',
  core: 'Core',
  testing: 'Testing',
  delivery: 'Entrega',
}

export type Template = 'template-python-hpc' | 'template-java-microservice' | 'template-data-fullstack'

/** A practice project, ready to be created in "Proyectos" with its tasks. */
export interface RoadmapProject {
  /** Also the suggested repository name. */
  id: string
  title: string
  language: 'Python' | 'Java' | 'C'
  level: Level
  stack: string[]
  template: Template
  /** How to adapt the template, when it doesn't fit as it is. */
  templateNote?: string
  /** What it does. */
  summary: string
  /** Why it is worth having in a portfolio. */
  value: string
  architecture: string
  /** Pattern → where it is applied. */
  patterns: [pattern: string, use: string][]
  /** Sections of the hub to use: sheet id and section title. */
  hub: [sheet: string, section: string][]
  /** Task title and, optionally, how to do it. */
  tasks: Record<Phase, [title: string, detail?: string][]>
  /** Definition of Done. */
  done: string[]
}
