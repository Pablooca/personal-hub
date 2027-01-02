import { useEffect, useReducer, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Plus } from 'lucide-react'
import { appendNote } from '../lib/capture'
import { fmtDate } from '../lib/format'
import { useSubmit } from '../lib/useSubmit'
import { useData } from '../state/data'
import { router } from '../state/router'
import { useToast } from '../state/toast'
import { useLeave } from '../state/unsaved'
import { Button, Field } from './ui'

/** The project whose page is open, if any. */
const openProject = () => {
  const { view, parts } = router().get()
  return view === 'projects' ? (parts[0] ?? '') : ''
}

/** A note at the end of the notes of a project. */
export function NoteForm({ onDone }: { onDone: () => void }) {
  const { data, update, reload, savedMessage } = useData()
  const toast = useToast()
  const leave = useLeave()
  const { busy, run } = useSubmit()
  const [text, setText] = useState('')
  const [id, setId] = useState(() => data.projects.find((p) => p.id === openProject())?.id ?? '')

  const latest = useRef(data)
  latest.current = data
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  const drawn = useRef<(() => void) | null>(null)
  useEffect(() => {
    drawn.current?.()
    drawn.current = null
  })

  async function save() {
    // The notes are one text: what another device added to them has to be here before writing it back.
    await reload()
    await new Promise<void>((done) => {
      drawn.current = done
      redraw()
    })
    const project = latest.current.projects.find((p) => p.id === id)
    if (!project) return toast('error', 'Ese proyecto ya no existe. Elige otro: la nota sigue aquí.')
    if (!(await update('projects', id, { notes: appendNote(project.notes, text, fmtDate(new Date(), { day: 'numeric', month: 'short', year: 'numeric' })) }))) return
    toast('success', savedMessage(id, `Nota añadida a «${project.title}»`))
    if (openProject() === id) {
      // Its page keeps the notes it opened with, and saving it would bring them back: open it again.
      flushSync(() => router().navigate({ view: 'projects' }, { replace: true }))
      router().navigate({ view: 'projects', parts: [id] }, { replace: true })
    }
    onDone()
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!text.trim() || !id) return
    const go = () => void run(save)
    if (openProject() === id) leave(go)
    else go()
  }

  const open = data.projects.filter((p) => p.status !== 'completed')
  const finished = data.projects.filter((p) => p.status === 'completed')
  const options = (list: typeof open) =>
    list.map((p) => (
      <option key={p.id} value={p.id}>
        {p.title}
      </option>
    ))
  if (!data.projects.length) return <p className="text-sm text-muted">Las notas se guardan en un proyecto y todavía no hay ninguno. Crea uno en Proyectos.</p>
  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Nota">
        <textarea className="field min-h-28" rows={4} value={text} onChange={(e) => setText(e.target.value)} maxLength={5000} readOnly={busy} />
      </Field>
      <Field label="Proyecto">
        <select className="field" value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Elige un proyecto</option>
          {options(open)}
          {finished.length > 0 && <optgroup label="Terminados">{options(finished)}</optgroup>}
        </select>
      </Field>
      <p className="text-xs text-muted">Se añade al final de sus notas, con la fecha de hoy.</p>
      <Button type="submit" variant="primary" className="w-full" disabled={!text.trim() || !id || busy}>
        <Plus className="size-4" /> {busy ? 'Guardando…' : 'Añadir nota'}
      </Button>
    </form>
  )
}
