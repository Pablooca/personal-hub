import { Suspense, lazy, useEffect, useState, type ComponentType, type FormEvent } from 'react'
import { CalendarPlus, CheckSquare, Footprints, History, Loader2, NotebookPen, Plus, Receipt, Swords } from 'lucide-react'
import { ADD_KINDS, readLastAdd, saveLastAdd, type AddKind } from '../lib/capture'
import { toDateKey } from '../lib/dates'
import { newTask, TASK_CATEGORY_LABELS } from '../lib/tasks'
import type { TaskCategory } from '../lib/types'
import { useData } from '../state/data'
import { useToast } from '../state/toast'
import type { ManageTab } from '../views/finance/Manage'
import { EventModal } from './EventModal'
import { NoteForm } from './NoteForm'
import { Button, Field, Modal, cx } from './ui'

/** A form that is downloaded when needed. If it can't be, it says so instead of taking the whole app down. */
const form = <P extends { onClose: () => void }>(load: () => Promise<ComponentType<P>>) => lazy(() => load().then((C) => ({ default: C }), () => ({ default: LoadFailed as ComponentType<P> })))
const ExpenseModal = form(() => import('../views/finance/TxForms').then(({ QuickEntry }) => ({ onClose, onManage }: { onClose: () => void; onManage: (t: ManageTab) => void }) => (
  <Modal open onClose={onClose} title="Nuevo movimiento">
    <QuickEntry bare defaultDate={toDateKey(new Date())} onManage={onManage} onDone={onClose} />
  </Modal>
)))
const ManageModal = lazy(() => import('../views/finance/Manage').then((m) => ({ default: m.ManageModal })))
const RunModal = form(() => import('../views/running/Runs').then((m) => m.RunModal))
const QuickMatch = form(() => import('./QuickMatch').then((m) => m.QuickMatch))

const LOOK: Record<AddKind, { label: string; icon: typeof Plus; cls: string }> = {
  task: { label: 'Tarea', icon: CheckSquare, cls: 'text-sky-600 dark:text-sky-400' },
  expense: { label: 'Movimiento', icon: Receipt, cls: 'text-rose-600 dark:text-rose-400' },
  event: { label: 'Evento', icon: CalendarPlus, cls: 'text-violet-600 dark:text-violet-400' },
  run: { label: 'Entreno', icon: Footprints, cls: 'text-emerald-600 dark:text-emerald-400' },
  match: { label: 'Partida', icon: Swords, cls: 'text-amber-600 dark:text-amber-400' },
  note: { label: 'Nota', icon: NotebookPen, cls: 'text-teal-600 dark:text-teal-400' },
}

/** Add anything from any screen. With `initial`, straight to its form. */
export function QuickAdd({ initial, onClose }: { initial?: AddKind; onClose: () => void }) {
  const { data } = useData()
  const [kind, setKind] = useState<AddKind | null>(initial ?? null)
  const [manage, setManage] = useState<ManageTab | null>(null)
  const [last] = useState(readLastAdd)
  const today = toDateKey(new Date())
  const goal = data.race_goals.filter((g) => g.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0] ?? data.race_goals[0] ?? null
  useEffect(() => {
    if (kind) saveLastAdd(kind)
  }, [kind])

  if (kind === 'event') return <EventModal draft={{ dateKey: today }} onClose={onClose} />
  if (kind === 'task' || kind === 'note')
    return (
      <Modal open onClose={onClose} title={kind === 'task' ? 'Nueva tarea' : 'Nueva nota'}>
        {kind === 'task' ? <TaskForm onDone={onClose} /> : <NoteForm onDone={onClose} />}
      </Modal>
    )
  if (kind)
    return (
      <Suspense fallback={<Loading onClose={onClose} />}>
        {kind === 'run' && <RunModal run={null} goal={goal} onClose={onClose} />}
        {kind === 'match' && <QuickMatch onClose={onClose} />}
        {kind === 'expense' && <ExpenseModal onClose={onClose} onManage={setManage} />}
        <Suspense fallback={null}>{manage && <ManageModal tab={manage} onTab={setManage} onClose={() => setManage(null)} />}</Suspense>
      </Suspense>
    )
  // The one used last goes first.
  const kinds = last ? [last, ...ADD_KINDS.filter((k) => k !== last)] : ADD_KINDS
  return (
    <Modal open onClose={onClose} title="Añadir">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {kinds.map((id) => {
          const { label, icon: Icon, cls } = LOOK[id]
          return (
            <button
              key={id}
              type="button"
              onClick={() => setKind(id)}
              aria-description={id === last ? 'La última que usaste' : undefined}
              className={cx('relative flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border text-sm font-medium transition', id === last ? 'border-accent bg-accent/10' : 'border-line bg-surface-2 hover:border-line-strong')}
            >
              {id === last && <History className="absolute top-2 right-2 size-3.5 text-accent" aria-hidden />}
              <Icon className={cx('size-6', cls)} /> {label}
            </button>
          )
        })}
      </div>
    </Modal>
  )
}

function Loading({ onClose }: { onClose: () => void }) {
  return (
    <Modal open dirty={false} onClose={onClose} title="Añadir">
      <p role="status" className="flex items-center gap-2 text-sm text-muted">
        <Loader2 className="size-4 animate-spin" /> Cargando…
      </p>
    </Modal>
  )
}

function LoadFailed({ onClose }: { onClose: () => void }) {
  return (
    <Modal open dirty={false} onClose={onClose} title="Añadir">
      <p className="text-sm">No se ha podido cargar el formulario. Comprueba la conexión y recarga la página.</p>
    </Modal>
  )
}

const JIRA_PREFIX = /^([A-Za-z][A-Za-z0-9]+-\d+)[\s:·-]+(.+)$/

/** A real task (it lands in Tareas), optionally with a date. */
export function TaskForm({ onDone }: { onDone?: () => void }) {
  const { data, create, savedMessage } = useData()
  const toast = useToast()
  const [title, setTitle] = useState('')
  const [owner, setOwner] = useState('cat:personal')
  const [due, setDue] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    const raw = title.trim()
    if (!raw) return
    const m = raw.match(JIRA_PREFIX)
    const [jira, text] = m ? [m[1], m[2].trim()] : [null, raw]
    setTitle('')
    const saved = await create('project_tasks', newTask(text, owner.startsWith('cat:') ? { category: owner.slice(4) as TaskCategory } : { projectId: owner }, 'todo', jira, { due_date: due || null }))
    if (saved) {
      toast('success', savedMessage(saved.id, 'Tarea añadida'))
      onDone?.()
    } else setTitle((now) => now || raw)
  }
  const today = new Date()
  const quick = (days: number) => {
    const d = new Date(today)
    d.setDate(d.getDate() + days)
    return toDateKey(d)
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Tarea">
        <input className="field" placeholder="p. ej. Escribir al tutor" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Pertenece a">
          <select className="field" value={owner} onChange={(e) => setOwner(e.target.value)}>
            {(Object.keys(TASK_CATEGORY_LABELS) as TaskCategory[]).map((c) => (
              <option key={c} value={`cat:${c}`}>
                {TASK_CATEGORY_LABELS[c]}
              </option>
            ))}
            <optgroup label="Proyectos">
              {data.projects
                .filter((p) => p.status !== 'completed')
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
            </optgroup>
          </select>
        </Field>
        <Field label="Fecha de fin">
          <input type="date" className="field num" value={due} onChange={(e) => setDue(e.target.value)} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['Hoy', quick(0)],
            ['Mañana', quick(1)],
            ['En una semana', quick(7)],
            ['Sin fecha', ''],
          ] as const
        ).map(([label, v]) => (
          <button key={label} type="button" aria-pressed={due === v} onClick={() => setDue(v)} className={cx('min-h-8 rounded-lg border px-2.5 text-xs', due === v ? 'border-accent bg-accent/10 font-medium' : 'border-line text-muted hover:text-fg')}>
            {label}
          </button>
        ))}
      </div>
      <Button type="submit" variant="primary" className="w-full" disabled={!title.trim()}>
        <Plus className="size-4" /> Añadir tarea
      </Button>
    </form>
  )
}
