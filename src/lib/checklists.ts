/** Ticks of a cheat-sheet checklist in one project (`project_checklists`). Pure. */
import type { NewRow, ProjectChecklist } from './types'

const of = (rows: readonly ProjectChecklist[], projectId: string, sheetId: string) => rows.filter((r) => r.project_id === projectId && r.sheet_id === sheetId)

/** Two devices may have started the same list without connection: both rows count. */
export const tickedIn = (rows: readonly ProjectChecklist[], projectId: string, sheetId: string): Set<string> => new Set(of(rows, projectId, sheetId).flatMap((r) => r.ticked))

export interface TickPlan {
  create: NewRow<'project_checklists'> | null
  update: { id: string; patch: Pick<ProjectChecklist, 'ticked'> }[]
}

/** What to write so that the items end up ticked or not; the other items stay as they are in each row. */
export function planTicks(rows: readonly ProjectChecklist[], projectId: string, sheetId: string, items: readonly string[], on: boolean): TickPlan {
  const mine = of(rows, projectId, sheetId)
  if (!on) {
    const off = new Set(items)
    return { create: null, update: mine.filter((r) => r.ticked.some((i) => off.has(i))).map((r) => ({ id: r.id, patch: { ticked: r.ticked.filter((i) => !off.has(i)) } })) }
  }
  const have = tickedIn(rows, projectId, sheetId)
  const added = [...new Set(items)].filter((i) => !have.has(i))
  if (!added.length) return { create: null, update: [] }
  if (!mine.length) return { create: { project_id: projectId, sheet_id: sheetId, ticked: added }, update: [] }
  return { create: null, update: [{ id: mine[0].id, patch: { ticked: [...mine[0].ticked, ...added] } }] }
}
