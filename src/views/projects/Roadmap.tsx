import { useState } from 'react'
import { Check, FolderOpen, Plus } from 'lucide-react'
import { Badge, Button, Modal } from '../../components/ui'
import { LEVELS, PHASES, PHASE_LABELS, ROADMAP, projectRow, projectTasks, type RoadmapProject } from '../../data/roadmap'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'

/** Nine practice projects (three levels × Python, Java and C), created here as ordinary projects with their tasks. */
export function Roadmap({ onClose, onOpen }: { onClose: () => void; onOpen: (id: string) => void }) {
  const { data, create, createMany, remove } = useData()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const existing = (p: RoadmapProject) => data.projects.find((x) => x.title === p.title)
  const pending = ROADMAP.filter((p) => !existing(p))

  async function add(projects: RoadmapProject[]) {
    setBusy(true)
    let added = 0
    for (const p of projects) {
      const project = await create('projects', projectRow(p))
      if (!project) break
      // A project without its tasks is useless: take it back and let the user retry.
      if (!(await createMany('project_tasks', projectTasks(p, project.id)))) {
        await remove('projects', project.id, { silent: true })
        break
      }
      added++
    }
    setBusy(false)
    if (added) toast('success', added === 1 ? 'Proyecto añadido' : `${added} proyectos añadidos`)
  }

  return (
    <Modal open full onClose={onClose} title="Roadmap: 9 proyectos prácticos">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">Cada uno se crea en «Pendiente» con su descripción, notas técnicas, criterios de aceptación y subtareas por fases.</p>
        <Button variant="primary" disabled={busy || pending.length === 0} onClick={() => void add(pending)}>
          {pending.length === 0 ? <Check className="size-4" /> : <Plus className="size-4" />}
          {busy ? 'Añadiendo…' : pending.length === 0 ? 'Todos añadidos' : pending.length === ROADMAP.length ? 'Añadir los 9' : `Añadir los ${pending.length} que faltan`}
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {LEVELS.flatMap((level) => ROADMAP.filter((p) => p.level === level)).map((p) => {
          const project = existing(p)
          return (
            <article key={p.id} className="flex flex-col rounded-xl border border-line bg-surface p-4">
              <div className="flex items-center gap-1.5">
                <Badge className="border-line text-muted">{p.language}</Badge>
                <Badge className="border-line text-muted">{p.level}</Badge>
                <span className="num ml-auto text-[11px] text-faint">{PHASES.reduce((n, f) => n + p.tasks[f].length, 0)} tareas</span>
              </div>
              <h3 className="mt-2 leading-snug font-semibold">{p.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{p.summary}</p>
              <dl className="mt-3 space-y-1 text-xs leading-relaxed">
                <Row label="Stack">{p.stack.join(', ')}</Row>
                <Row label="Patrones">{p.patterns.map(([name]) => name).join(', ')}</Row>
                <Row label="Plantilla">{p.template}</Row>
                <Row label="Fases">{PHASES.map((f) => `${PHASE_LABELS[f]} ${p.tasks[f].length}`).join(' · ')}</Row>
              </dl>
              <div className="mt-auto pt-3">
                {project ? (
                  <Button size="sm" onClick={() => onOpen(project.id)} disabled={busy}>
                    <FolderOpen className="size-3.5" /> Abrir
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => void add([p])} disabled={busy}>
                    <Plus className="size-3.5" /> Añadir
                  </Button>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </Modal>
  )
}

function Row({ label, children }: { label: string; children: string }) {
  return (
    <div>
      <dt className="inline text-faint">{label}: </dt>
      <dd className="inline">{children}</dd>
    </div>
  )
}
