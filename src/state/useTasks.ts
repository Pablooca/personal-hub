import { useCallback } from 'react'
import { toDateKey } from '../lib/dates'
import { nextOccurrence, taskStatusPatch } from '../lib/tasks'
import type { ProjectTask, TaskStatus } from '../lib/types'
import { useData } from './data'
import { useToast } from './toast'

/** Change a task's status; completing a recurring one creates the next. False if it couldn't be saved. */
export function useTaskActions() {
  const { update, create, savedMessage } = useData()
  const toast = useToast()
  const setStatus = useCallback(
    async (t: ProjectTask, status: TaskStatus, patch: Partial<ProjectTask> = {}) => {
      const merged = { ...t, ...patch }
      const next = status === 'done' && !t.is_done ? nextOccurrence(merged, toDateKey(new Date())) : null
      // The finished one stops repeating: reopening and closing it again must not create another.
      const saved = await update('project_tasks', t.id, { ...patch, ...taskStatusPatch(status), ...(next ? { recurrence: null } : {}) })
      // Still open on the server: a next one now would leave two.
      if (!saved) return false
      if (!next) return true
      const created = await create('project_tasks', next)
      if (created) toast('success', savedMessage(created.id, `Siguiente: ${next.due_date!.split('-').reverse().join('/')}`))
      // Without a next one the series would end here: leave it repeating.
      else await update('project_tasks', t.id, { recurrence: merged.recurrence })
      return created !== null
    },
    [update, create, savedMessage, toast],
  )
  return { setStatus }
}
