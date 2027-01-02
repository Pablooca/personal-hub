import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check as CheckIcon, Copy, CopyPlus, FolderKanban, RotateCcw } from 'lucide-react'
import { Button, Check, ProgressBar, cx } from '../../components/ui'
import type { Section } from '../../data/cheatsheets'
import { tickedIn } from '../../lib/checklists'
import { checkIds, checklistChoice, chooseChecklist, itemId, itemsOf } from '../../lib/projectSheets'
import { activeProjects } from '../../lib/projects'
import { tickQueue, type Wanted } from '../../lib/tickQueue'
import type { Project } from '../../lib/types'
import { useData } from '../../state/data'
import { useNav } from '../../state/nav'
import { useToast } from '../../state/toast'

const KEY = 'ph-checklists'

/** Items ticked on this device, by sheet. The ones of a project are in the database. */
function readAll(): Record<string, string[]> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, string[]>
  } catch {
    return {}
  }
}

interface ChecklistApi {
  ticked: ReadonlySet<string>
  toggle(id: string): void
  reset(): void
  /** Projects can have their own ticks (the database is ready for it). */
  shared: boolean
  /** Project whose ticks are shown; null = the ones of this device. */
  project: Project | null
  choose(id: string | null): void
  /** Ticks of this device, and how to add some of them to the project. They stay here too. */
  local: ReadonlySet<string>
  add(ids: string[]): void
  /** A project was chosen, but its ticks can't be read now. */
  waiting: boolean
}

const Ctx = createContext<ChecklistApi | null>(null)
const NONE: Wanted = new Map()

/** Ticks of a sheet in one project, saved for every device. What is still on its way is already shown. */
function useProjectTicks(projectId: string | null, sheetId: string) {
  const { data, create, update } = useData()
  const rows = useRef(data.project_checklists)
  rows.current = data.project_checklists
  const key = `${projectId}|${sheetId}`
  const [wanted, setWanted] = useState<{ key: string; map: Wanted }>({ key, map: NONE })
  const queue = useMemo(
    () =>
      projectId
        ? tickQueue(projectId, sheetId, { rows: () => rows.current, create: (row) => create('project_checklists', row), update: (id, patch) => update('project_checklists', id, patch) }, (map) => setWanted({ key, map }))
        : null,
    [projectId, sheetId, key, create, update],
  )
  const ticked = useMemo(() => {
    const out = projectId ? tickedIn(data.project_checklists, projectId, sheetId) : new Set<string>()
    for (const [id, on] of wanted.key === key ? wanted.map : NONE) if (on) out.add(id)
    else out.delete(id)
    return out
  }, [data.project_checklists, projectId, sheetId, key, wanted])
  return { ticked, queue, saved: () => tickedIn(rows.current, projectId!, sheetId) }
}

export function ChecklistProvider({ sheetId, children }: { sheetId: string; children: ReactNode }) {
  const { data, lote2Ready } = useData()
  const toast = useToast()
  const [all, setAll] = useState(readAll)
  const [choice, setChoice] = useState({ sheetId, id: checklistChoice(sheetId) })
  if (choice.sheetId !== sheetId) setChoice({ sheetId, id: checklistChoice(sheetId) })
  const chosen = data.projects.find((p) => p.id === choice.id) ?? null
  const project = lote2Ready ? chosen : null
  const { ticked: inProject, queue, saved } = useProjectTicks(project?.id ?? null, sheetId)

  const local = new Set(all[sheetId] ?? [])
  const save = (ids: string[]) => {
    const next = { ...all, [sheetId]: ids }
    setAll(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }
  const ticked = project ? inProject : local

  /** Unlike the ticks of this device, these go away everywhere: they can be put back. */
  async function resetProject() {
    const before = [...inProject]
    await queue!.set(before, false)
    if (saved().size) return // refused: the user has been told
    toast('success', `Lista de «${project!.title}» a cero`, { label: 'Deshacer', onClick: () => void queue!.set(before, true) })
  }

  const api: ChecklistApi = {
    ticked,
    toggle: (id) => (project ? void queue!.set([id], !ticked.has(id)) : save(local.has(id) ? [...local].filter((x) => x !== id) : [...local, id])),
    reset: () => (project ? void resetProject() : save([])),
    shared: lote2Ready,
    project,
    choose: (id) => {
      chooseChecklist(sheetId, id)
      setChoice({ sheetId, id })
    },
    local,
    add: (ids) => void queue?.set(ids, true),
    waiting: !lote2Ready && chosen !== null,
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function CheckItems({ section, items, render }: { section: string; items: string[]; render: (text: string) => ReactNode }) {
  const api = useContext(Ctx)
  return (
    <ul className="space-y-1.5 text-sm leading-relaxed">
      {items.map((item) => {
        const id = itemId(section, item)
        const done = api?.ticked.has(id) ?? false
        return (
          <li key={id} className="flex items-start gap-2.5">
            <div className="pt-0.5">
              <Check checked={done} onChange={() => api?.toggle(id)} label={item} />
            </div>
            <button type="button" className={cx('min-w-0 text-left', done && 'text-faint line-through')} onClick={() => api?.toggle(id)} tabIndex={-1}>
              {render(item)}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** Progress of the whole sheet, with "copy as Markdown" (for an issue or a PR) and "start again". */
export function ChecklistBar({ sections }: { sections: Section[] }) {
  const api = useContext(Ctx)
  const [copied, setCopied] = useState(false)
  const ids = checkIds(sections)
  if (!api || ids.length === 0) return null
  const done = ids.filter((id) => api.ticked.has(id)).length

  async function copy() {
    const text = sections
      .filter((s) => itemsOf(s).length)
      .map((s) => `## ${s.title}\n\n${itemsOf(s).map((i) => `- [${api!.ticked.has(itemId(s.id, i)) ? 'x' : ' '}] ${i}`).join('\n')}`)
      .join('\n\n')
    try {
      await navigator.clipboard.writeText(`${text}\n`)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard not available */
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <ChecklistOwner ids={ids} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="flex min-w-40 flex-1 items-center gap-3">
          <ProgressBar value={(done / ids.length) * 100} tone="emerald" />
          <span className="num shrink-0 text-xs text-muted">
            {done}/{ids.length}
          </span>
        </div>
        <Button size="sm" onClick={() => void copy()} title="Para pegarla en un issue, un PR o las notas de un proyecto">
          {copied ? <CheckIcon className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />} {copied ? 'Copiada' : 'Copiar lista'}
        </Button>
        <Button size="sm" variant="ghost" onClick={api.reset} disabled={done === 0}>
          <RotateCcw className="size-3.5" /> Reiniciar
        </Button>
      </div>
    </div>
  )
}

/** Whose ticks these are: this device's or a project's. */
function ChecklistOwner({ ids }: { ids: string[] }) {
  const api = useContext(Ctx)!
  const { data } = useData()
  const { open } = useNav()
  if (api.waiting) return <p className="text-xs text-muted">Ahora ves las marcas de este dispositivo. Las del proyecto aparecerán al conectar.</p>
  if (!api.shared || !data.projects.length) return null
  const active = activeProjects(data.projects)
  const rest = data.projects.filter((p) => !active.includes(p))
  const option = (p: Project) => (
    <option key={p.id} value={p.id}>
      {p.title}
    </option>
  )
  const missing = api.project ? ids.filter((id) => api.local.has(id) && !api.ticked.has(id)) : []
  return (
    <>
      <div className="flex items-center gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 text-xs text-muted">
          <span className="shrink-0">Marcas de</span>
          <select aria-label="Marcas de" className="field min-w-0 flex-1" value={api.project?.id ?? ''} onChange={(e) => api.choose(e.target.value || null)}>
            <option value="">Este dispositivo</option>
            {active.length > 0 && <optgroup label="Proyectos activos">{active.map(option)}</optgroup>}
            {rest.length > 0 && <optgroup label="Otros proyectos">{rest.map(option)}</optgroup>}
          </select>
        </label>
        {api.project && (
          <Button size="sm" variant="ghost" onClick={() => open({ kind: 'project', id: api.project!.id })}>
            <FolderKanban className="size-3.5" /> Ver proyecto
          </Button>
        )}
      </div>
      {missing.length > 0 && (
        <Button size="sm" className="self-start" onClick={() => api.add(missing)} title="Las de este dispositivo no cambian">
          <CopyPlus className="size-3.5" /> Copiar aquí {missing.length === 1 ? 'la marca' : `las ${missing.length} marcas`} de este dispositivo
        </Button>
      )}
    </>
  )
}
