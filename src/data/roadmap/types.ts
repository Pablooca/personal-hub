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

/**
 * A task written as a refined ticket. All the text is plain (the app shows it in a text box), and
 * explains what to build and why without giving the code.
 */
export interface TaskSpec {
  /** Never changes: it is how a task already created is found again. */
  id: string
  /** Title and description it had before being a ticket, to recognise the ones created back then. */
  was?: [title: string, detail?: string]
  title: string
  why: string
  design: string[]
  gotchas: string[]
  check: string[]
}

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
  /** Tickets or, in the projects not rewritten yet, a title and how to do it. */
  tasks: Record<Phase, (TaskSpec | [title: string, detail?: string])[]>
  /** Definition of Done. */
  done: string[]
  /** `textHash` of every earlier description and notes, so they can be updated without stepping on the user's edits. */
  previous?: string[]
}
