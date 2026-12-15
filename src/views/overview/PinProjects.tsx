import { Pin } from 'lucide-react'
import { Button, Modal, cx } from '../../components/ui'
import { MAX_PINNED, activeProjects, pinnedProjects } from '../../lib/projects'
import { AREA_LABELS, STATUS_STYLES } from '../../lib/theme'
import { useData } from '../../state/data'

/** Choose which active projects the overview shows. Every tap is saved at once. */
export function PinProjects({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, update } = useData()
  const pinned = pinnedProjects(data.projects)
  const full = pinned.length >= MAX_PINNED
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Fijar proyectos en el Resumen"
      footer={
        <Button variant="primary" onClick={onClose}>
          Listo
        </Button>
      }
    >
      <p className="mb-3 text-sm text-muted" aria-live="polite">
        <span className="num font-semibold text-fg">
          {pinned.length}/{MAX_PINNED}
        </span>{' '}
        fijados. {pinned.length === 0 ? 'Sin ninguno fijado se muestran los de fecha de fin más cercana.' : full ? 'Quita uno para fijar otro.' : 'Aparecen en el orden en que los fijas.'}
      </p>
      <ul className="space-y-1.5">
        {activeProjects(data.projects).map((p) => {
          const at = pinned.findIndex((x) => x.id === p.id)
          const on = at >= 0
          return (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={on}
                disabled={!on && full}
                onClick={() => void update('projects', p.id, { pinned_at: on ? null : new Date().toISOString() })}
                className={cx('flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition disabled:opacity-45', on ? 'border-accent bg-accent/10' : 'border-line bg-surface-2 enabled:hover:border-line-strong')}
              >
                <Pin className={cx('size-4 shrink-0', on ? 'fill-current text-accent' : 'text-faint')} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{p.title}</span>
                  <span className="block truncate text-xs text-muted">
                    {AREA_LABELS[p.area]} · {STATUS_STYLES[p.status].label} · {p.progress}%
                  </span>
                </span>
                {on && <span className="num text-xs text-muted">{at + 1}.º</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </Modal>
  )
}
