/**
 * Saves the ticks of a project's checklist one write after another: a second tap can't create the same
 * list twice nor overtake the first one. It goes on if the page is left meanwhile. No React here.
 */
import { planTicks } from './checklists.ts'
import type { NewRow, ProjectChecklist } from './types'

export interface TickStore {
  rows(): readonly ProjectChecklist[]
  create(row: NewRow<'project_checklists'>): Promise<ProjectChecklist | null>
  update(id: string, patch: Pick<ProjectChecklist, 'ticked'>): Promise<boolean>
}

export type Wanted = ReadonlyMap<string, boolean>

/** One after another, whichever list they are for. */
let tail: Promise<unknown> = Promise.resolve()

/** `onChange` gets what has been asked for and is not saved yet. `pause`: time for the screen to take each write in. */
export function tickQueue(projectId: string, sheetId: string, store: TickStore, onChange: (wanted: Wanted) => void, pause = 30) {
  const wanted = new Map<string, boolean>()
  let running = false

  async function run() {
    let rows = [...store.rows()]
    while (wanted.size) {
      const batch = [...wanted]
      for (const on of [true, false]) {
        const items = batch.filter(([, v]) => v === on).map(([id]) => id)
        const plan = planTicks(rows, projectId, sheetId, items, on)
        const made = plan.create && (await store.create(plan.create))
        if (made) rows.push(made)
        for (const { id, patch } of plan.update) if (await store.update(id, patch)) rows = rows.map((r) => (r.id === id ? { ...r, ...patch } : r))
      }
      await new Promise((r) => setTimeout(r, pause))
      // Saved, or refused (the user has been told): either way, show what there is. Unless it was changed meanwhile.
      for (const [id, v] of batch) if (wanted.get(id) === v) wanted.delete(id)
      onChange(new Map(wanted))
    }
  }

  return {
    set(items: readonly string[], on: boolean): Promise<unknown> {
      for (const i of items) wanted.set(i, on)
      onChange(new Map(wanted))
      if (!running) {
        running = true
        tail = tail.then(run).catch(() => {}).finally(() => (running = false))
      }
      return tail
    },
  }
}
