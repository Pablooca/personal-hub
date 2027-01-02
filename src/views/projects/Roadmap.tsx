import { useMemo, useState } from 'react'
import { Check, FolderOpen, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { Badge, Button, Modal, cx } from '../../components/ui'
import { LEVELS, PHASES, PHASE_LABELS, PORTFOLIO, REVIEW_PROJECTS, ROADMAP, projectRow, projectTasks, type RoadmapProject } from '../../data/roadmap'
import { roadmapIdOf } from '../../data/roadmap/link'
import { retiredProjects } from '../../data/roadmap/retired'
import { planSync } from '../../data/roadmap/sync'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'

/** C refreshers and nine portfolio projects on sports data (three levels × Python, Java and C), created here as ordinary projects with their tasks. */
export function Roadmap({ onClose, onOpen }: { onClose: () => void; onOpen: (id: string) => void }) {
  const { data, lote2Ready, create, createMany, remove, removeMany, update, savedManyMessage } = useData()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const existing = (p: RoadmapProject) => data.projects.find((x) => x.roadmap_id === p.id) ?? data.projects.find((x) => roadmapIdOf(x) === p.id)
  const pending = ROADMAP.filter((p) => !existing(p))

  const retired = useMemo(() => retiredProjects(data.projects, data.project_tasks), [data.projects, data.project_tasks])

  const plans = useMemo(
    () =>
      ROADMAP.flatMap((p) => {
        const project = existing(p)
        return project ? [{ project, plan: planSync(p, project, projectRow(p), data.project_tasks.filter((t) => t.project_id === project.id)) }] : []
      }),
    [data.projects, data.project_tasks],
  )
  const sum = (f: (x: (typeof plans)[number]) => number) => plans.reduce((n, x) => n + f(x), 0)
  const outdated = sum(({ plan }) => plan.tasks.length + Object.keys(plan.project).length)
  const untouched = [
    [sum(({ plan }) => plan.edited), 'con cambios tuyos'],
    [sum(({ plan }) => plan.missing), 'sin localizar (renombradas o borradas)'],
  ].flatMap(([n, text]) => (n ? [`${n} ${text}`] : []))

  /** Only titles, descriptions and notes. Keeps what there was, so that it can be undone. */
  async function sync() {
    setBusy(true)
    const before: (() => Promise<boolean>)[] = []
    let ok = true
    for (const { project, plan } of plans) {
      for (const { id, patch } of plan.tasks) {
        const old = data.project_tasks.find((t) => t.id === id)!
        ok = ok && (await update('project_tasks', id, patch))
        if (!ok) break
        before.push(() => update('project_tasks', id, { title: old.title, description: old.description }))
      }
      if (ok && Object.keys(plan.project).length) {
        ok = await update('projects', project.id, plan.project)
        if (ok) before.push(() => update('projects', project.id, { description: project.description, notes: project.notes }))
      }
      if (!ok) break
    }
    setBusy(false)
    if (!before.length) return
    const touched = plans.flatMap(({ project, plan }) => [project.id, ...plan.tasks.map((t) => t.id)])
    toast(ok ? 'success' : 'error', ok ? savedManyMessage(touched, 'Descripciones sincronizadas') : 'Sincronización a medias: vuelve a pulsar para seguir', {
      label: 'Deshacer',
      onClick: () => void (async () => {
        for (const undo of before) if (!(await undo())) return
      })(),
    })
  }

  async function add(projects: RoadmapProject[]) {
    setBusy(true)
    const added: string[] = []
    let count = 0
    for (const p of projects) {
      const project = await create('projects', { ...projectRow(p), ...(lote2Ready ? { roadmap_id: p.id } : {}) })
      if (!project) break
      // A project without its tasks is useless: take it back and let the user retry.
      const tasks = await createMany('project_tasks', projectTasks(p, project.id))
      if (!tasks) {
        await remove('projects', project.id, { silent: true })
        break
      }
      added.push(project.id, ...tasks.map((t) => t.id))
      count++
    }
    setBusy(false)
    if (count) toast('success', savedManyMessage(added, count === 1 ? 'Proyecto añadido' : `${count} proyectos añadidos`))
  }

  return (
    <Modal open full onClose={onClose} title="Roadmap: proyectos de datos deportivos">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">Cada uno se crea en «Pendiente» con su descripción, notas técnicas, criterios de aceptación y subtareas por fases. Los de repaso de C van con prioridad alta para salir antes.</p>
        <div className="flex flex-wrap gap-2">
          {outdated > 0 && (
            <Button disabled={busy} onClick={() => void sync()}>
              <RefreshCw className="size-4" /> Sincronizar descripciones
            </Button>
          )}
          <Button variant="primary" disabled={busy || pending.length === 0} onClick={() => void add(pending)}>
            {pending.length === 0 ? <Check className="size-4" /> : <Plus className="size-4" />}
            {busy ? 'Guardando…' : pending.length === 0 ? 'Todos añadidos' : pending.length === ROADMAP.length ? `Añadir los ${ROADMAP.length}` : `Añadir los ${pending.length} que faltan`}
          </Button>
        </div>
        {(outdated > 0 || sum(({ plan }) => plan.edited) > 0) && (
          <p className="w-full text-xs text-muted">
            {outdated > 0 && 'Hay descripciones nuevas para proyectos que ya tienes. Sincronizar solo cambia títulos, descripciones y notas: no toca estados ni fechas. '}
            {untouched.length > 0 && `No se tocan: ${untouched.join(' y ')}.`}
          </p>
        )}
      </div>
      {retired.untouched.length + retired.started.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-xs text-muted">
          <p>
            Tienes {retired.untouched.length + retired.started.length} del roadmap anterior, que estos sustituyen.
            {retired.started.length > 0 && ` No se quitan los que tienen avances o notas tuyas: ${retired.started.map((p) => p.title.split(':')[0]).join(', ')}.`}
          </p>
          {retired.untouched.length > 0 && (
            <Button size="sm" disabled={busy} onClick={() => void removeMany('projects', retired.untouched.map((p) => p.id))}>
              <Trash2 className="size-3.5" /> Quitar {retired.untouched.length} sin empezar
            </Button>
          )}
        </div>
      )}
      {[
        { title: 'Antes: repaso de C (nivel universitario)', text: 'Para recuperar soltura: ficheros y cadenas, memoria dinámica y listas, y árboles, colas y pilas.', list: REVIEW_PROJECTS },
        { title: 'Portfolio: 9 proyectos', text: 'Tres niveles en Python, Java y C. Todos en repositorios públicos; los marcados con ★ van también en tu web y en el CV.', list: LEVELS.flatMap((level) => PORTFOLIO.filter((p) => p.level === level)) },
      ].map((group) => (
        <section key={group.title} className="mb-5">
          <h3 className="text-sm font-semibold">{group.title}</h3>
          <p className="mb-2 text-xs text-muted">{group.text}</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {group.list.map((p) => {
          const project = existing(p)
          return (
            <article key={p.id} className={cx('flex flex-col rounded-xl border bg-surface p-4', p.showcase ? 'border-accent/50' : 'border-line')}>
              <div className="flex items-center gap-1.5">
                <Badge className="border-line text-muted">{p.domain}</Badge>
                <Badge className="border-line text-muted">{p.language}</Badge>
                <Badge className="border-line text-muted">{p.level}</Badge>
                <span className="num ml-auto text-[11px] text-faint">{PHASES.reduce((n, f) => n + p.tasks[f].length, 0)} tareas</span>
              </div>
              <h3 className="mt-2 leading-snug font-semibold">{p.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{p.summary}</p>
              <dl className="mt-3 space-y-1 text-xs leading-relaxed">
                <Row label="Stack">{p.stack.join(', ')}</Row>
                <Row label="Patrones">{p.patterns.map(([name]) => name).join(', ')}</Row>
                <Row label="Destino">
                  {p.showcase ? '★ GitHub público, web y CV' : 'GitHub público (no va en la web ni en el CV)'}
                </Row>
                <Row label="Plantilla">{p.template ?? 'ninguna: repositorio vacío con Makefile'}</Row>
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
        </section>
      ))}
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
