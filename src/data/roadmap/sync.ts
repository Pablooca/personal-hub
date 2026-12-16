import type { Project, ProjectTask } from '../../lib/types.ts'
import { LEGACY } from './legacy.ts'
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
    `OJO CON ESTOS CASOS\n${list(t.gotchas)}`,
    `CÓMO PROBAR QUE ESTÁ BIEN\n${list(t.check)}`,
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

export interface SyncPlan {
  project: Partial<Pick<Project, 'description' | 'notes'>>
  tasks: { id: string; patch: Pick<ProjectTask, 'title' | 'description'> }[]
  /** Texts that would change but have edits of the user, so they are not touched. */
  edited: number
  /** Tickets whose task is not in the project: renamed before they had an identifier, or deleted. */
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
  const byTitle = new Map<string, ProjectTask>()
  for (const t of tasks) {
    const key = FOOTER.exec(t.description ?? '')?.[1]
    if (key) byKey.set(key, t)
    else byTitle.set(t.title, t)
  }
  for (const phase of PHASES) {
    for (const spec of p.tasks[phase]) {
      const next = ticket(p, phase, spec)
      const key = `${p.id}/${spec.id}`
      const known = byKey.get(key)
      if (known) {
        const m = FOOTER.exec(known.description)!
        const above = known.description.slice(0, m.index).trimEnd()
        const notes = known.description.slice(m.index + m[0].length)
        // Same last line, same version: nothing new to offer, edited or not.
        if (next.description.endsWith(m[0])) continue
        if (textHash(`${known.title}\n${above}`) !== m[2]) plan.edited++
        else plan.tasks.push({ id: known.id, patch: { title: next.title, description: next.description + notes } })
        continue
      }
      const was = LEGACY[key]
      const old = was && byTitle.get(plain(`${PHASE_LABELS[phase]}: ${was[0]}`))
      if (!old) {
        plan.missing++
        continue
      }
      // From before the tickets: what the user had written there is kept as notes.
      const mine = (old.description ?? '').trim()
      const notes = mine && mine !== plain(was[1] ?? '') ? `\n\n${mine}` : ''
      plan.tasks.push({ id: old.id, patch: { title: next.title, description: next.description + notes } })
    }
  }
  if (plan.tasks.length || Object.keys(plan.project).length) plan.edited += mine
  return plan
}

/** Titles and descriptions are shown as plain text in the app. */
export const plain = (s: string) => s.replace(/`|\*\*/g, '')
