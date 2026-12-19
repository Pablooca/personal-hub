export const LEVELS = ['Básico', 'Intermedio', 'Avanzado'] as const
export type Level = (typeof LEVELS)[number]
/** Refresher projects, university level, done before the portfolio ones. */
export const REVIEW_LEVEL = 'Repaso'

/** In order of priority. */
export const DOMAINS = ['Baloncesto', 'Fútbol', 'Motorsport'] as const
export type Domain = (typeof DOMAINS)[number]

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
  level: Level | typeof REVIEW_LEVEL
  domain: Domain
  stack: string[]
  /** Refresher projects start from an empty repository. */
  template?: Template
  /** How to adapt the template, when it doesn't fit as it is. */
  templateNote?: string
  /** Where the data comes from and under which terms. */
  data: string
  /** The real problem it solves. */
  summary: string
  /** What it proves to a recruiter or a Tech Lead of a data team. */
  value: string
  architecture: string
  /** Pattern → where it is applied. */
  patterns: [pattern: string, use: string][]
  /** Sections of the hub to use: sheet id and section title. */
  hub: [sheet: string, section: string][]
  tasks: Record<Phase, TaskSpec[]>
  /** Definition of Done. */
  done: string[]
  /** Three lines for the CV (action, technology, result). The figures in brackets are for the user to measure. */
  /** Refresher projects are not for the CV. */
  cv?: [string, string, string]
  /** `textHash` of every earlier description and notes, so they can be updated without stepping on the user's edits. */
  previous?: string[]
}
