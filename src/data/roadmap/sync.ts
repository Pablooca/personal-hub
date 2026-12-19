import type { Project, ProjectTask } from '../../lib/types.ts'
import { PHASES, PHASE_LABELS, type RoadmapProject, type TaskSpec } from './types.ts'

/** FNV-1a. Only tells apart "as we wrote it" from "edited by the user"; not for security. */
export function textHash(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(36)
}

const list = (items: string[]) => items.map((x) => `- ${x}`).join('\n')

/** The ticket as plain text, without the last line. */
const ticketText = (t: TaskSpec) =>
  [
    `CONTEXTO\n${t.why}`,
    `QUÉ HAY QUE CONSTRUIR\n${list(t.design)}`,
    `ANTES DE EMPEZAR: LO QUE NECESITAS SABER\n${list(t.concepts.map(([term, meaning]) => `${term}: ${meaning}`))}`,
    `PASO A PASO\n${t.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
    `OJO CON ESTOS CASOS\n${list(t.gotchas)}`,
    `CÓMO PROBAR QUE ESTÁ BIEN\n${list(t.check)}`,
    `SI TE ATASCAS\n${list(t.stuck)}`,
  ].join('\n\n')

/**
 * Last line of a ticket. The code is the hash of the title and the text above it, so an edited
 * ticket is recognised and left alone. Whatever comes below the line belongs to the user.
 */
const footer = (key: string, hash: string) => `--- Roadmap ${key} · ${hash} · Tus notas, debajo de esta línea ---`
const FOOTER = /^--- Roadmap (\S+) · (\S+) · Tus notas, debajo de esta línea ---$/m

export function ticket(p: RoadmapProject, phase: (typeof PHASES)[number], t: TaskSpec): { title: string; description: string } {
  const title = `${PHASE_LABELS[phase]}: ${t.title}`
  const text = ticketText(t)
  return { title, description: `${text}\n\n${footer(`${p.id}/${t.id}`, textHash(`${title}\n${text}`))}` }
}

/** A ticket exactly as it was created, with nothing edited and no notes below the last line. */
export function isOriginalTicket(t: Pick<ProjectTask, 'title' | 'description'>): boolean {
  const m = FOOTER.exec(t.description ?? '')
  return !!m && !t.description.slice(m.index + m[0].length).trim() && textHash(`${t.title}\n${t.description.slice(0, m.index).trimEnd()}`) === m[2]
}

export interface SyncPlan {
  project: Partial<Pick<Project, 'description' | 'notes'>>
  tasks: { id: string; patch: Pick<ProjectTask, 'title' | 'description'> }[]
  /** Texts that would change but have edits of the user, so they are not touched. */
  edited: number
  /** Tickets whose task is not in the project any more. */
  missing: number
}

/**
 * What has to change in a project already created so that it says the same as the roadmap.
 * Only titles, descriptions and notes: never the state, dates or priority, and nothing is added or deleted.
 */
export function planSync(p: RoadmapProject, current: Pick<Project, 'description' | 'notes'>, row: Pick<Project, 'description' | 'notes'>, tasks: ProjectTask[]): SyncPlan {
  const plan: SyncPlan = { project: {}, tasks: [], edited: 0, missing: 0 }
  /** Edited, but there is no way to tell from which version: only worth saying when something else changes. */
  let mine = 0
  for (const field of ['description', 'notes'] as const) {
    if (current[field] === row[field]) continue
    if (!current[field] || p.previous?.includes(textHash(current[field]))) plan.project[field] = row[field]
    else if (p.previous) mine++
  }

  const byKey = new Map<string, ProjectTask>()
  for (const t of tasks) {
    const key = FOOTER.exec(t.description ?? '')?.[1]
    if (key) byKey.set(key, t)
  }
  for (const phase of PHASES) {
    for (const spec of p.tasks[phase]) {
      const next = ticket(p, phase, spec)
      const known = byKey.get(`${p.id}/${spec.id}`)
      if (!known) {
        plan.missing++
        continue
      }
      const m = FOOTER.exec(known.description)!
      // Same last line, same version: nothing new to offer, edited or not.
      if (next.description.endsWith(m[0])) continue
      const above = known.description.slice(0, m.index).trimEnd()
      const notes = known.description.slice(m.index + m[0].length)
      if (textHash(`${known.title}\n${above}`) !== m[2]) plan.edited++
      else plan.tasks.push({ id: known.id, patch: { title: next.title, description: next.description + notes } })
    }
  }
  if (plan.tasks.length || Object.keys(plan.project).length) plan.edited += mine
  return plan
}

/** Titles and descriptions are shown as plain text in the app. */
export const plain = (s: string) => s.replace(/`|\*\*/g, '')
