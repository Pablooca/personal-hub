import { useState } from 'react'
import { AlertTriangle, Download } from 'lucide-react'
import { explainRefusal } from '../data/errors.ts'
import type { Op, RefusedWrite } from '../data/hybrid'
import { TABLE_LABELS } from '../lib/backup'
import { toDateKey } from '../lib/dates'
import { downloadText } from '../lib/download'
import type { Dataset } from '../lib/types'
import { useData } from '../state/data'
import { useToast } from '../state/toast'
import { Button } from './ui'

const NAME_FIELDS = ['title', 'name', 'description', 'term', 'opponent', 'label', 'date', 'lesson']
const nameOf = (row: object | undefined) => {
  const r = (row ?? {}) as Record<string, unknown>
  const name = NAME_FIELDS.map((f) => r[f]).find((v) => typeof v === 'string' && v.trim()) as string | undefined
  const amount = typeof r.amount === 'number' ? ` (${r.amount.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })})` : ''
  return name ? `«${name.trim().slice(0, 80)}»${amount}` : amount.trim()
}

/** «Movimientos: nuevo · «Cena» (20 €)» */
function describe(op: Op, data: Dataset): string {
  const row = (id: string) => (data[op.table] as { id: string }[]).find((r) => r.id === id)
  const label = TABLE_LABELS[op.table] ?? op.table
  const of = (n: number, name: string) => (n === 1 ? name : `${n} registros${name ? ` (${name}…)` : ''}`)
  const [what, detail] =
    op.kind === 'insert' || op.kind === 'upsert'
      ? ['guardar', of(op.rows.length, nameOf(op.rows[0]))]
      : op.kind === 'update'
        ? ['modificar', nameOf({ ...row(op.id), ...op.patch })]
        : op.kind === 'remove'
          ? ['eliminar', of(op.ids.length, nameOf(row(op.ids[0])))]
          : ['modificar varios', nameOf(op.patch)]
  return [`${label}: ${what}`, detail].filter(Boolean).join(' · ')
}

/** Changes the server didn't take: nothing is lost until the user says so. */
export function RefusedWrites() {
  const { data, refused, retryRefused, discardRefused } = useData()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  /** What is about to be discarded: one id, or all. */
  const [asking, setAsking] = useState<string | null>(null)
  if (!refused.length) return null
  const all = refused.map((r) => r.op.op_id)

  async function retry(ids: string[]) {
    setBusy(true)
    try {
      await retryRefused(ids)
    } finally {
      setBusy(false)
    }
  }
  function discard(ids: string[]) {
    discardRefused(ids)
    setAsking(null)
    toast('success', ids.length === 1 ? 'Cambio descartado' : `${ids.length} cambios descartados`)
  }
  const confirm = (ids: string[]) => (
    <span className="flex flex-wrap items-center gap-2 text-xs" role="group" aria-label="Confirmar">
      <span>{ids.length === 1 ? '¿Descartarlo? No se puede recuperar.' : `¿Descartar los ${ids.length}? No se pueden recuperar.`}</span>
      <Button size="sm" autoFocus onClick={() => setAsking(null)}>
        Conservar
      </Button>
      <Button size="sm" variant="danger" onClick={() => discard(ids)}>
        Sí, descartar
      </Button>
    </span>
  )

  return (
    <section className="rounded-lg border border-rose-500/40 bg-rose-500/5 p-3" aria-labelledby="refused-title">
      <h3 id="refused-title" className="flex items-center gap-2 text-sm font-semibold">
        <AlertTriangle className="size-4 text-rose-500" /> Cambios rechazados por el servidor
      </h3>
      <p className="mt-1 text-xs text-muted">Se guardan en este dispositivo, también al cerrar sesión, hasta que los reintentes o los descartes.</p>
      <ul className="mt-2 divide-y divide-line">
        {refused.map((r: RefusedWrite) => {
          const id = r.op.op_id
          return (
            <li key={id} className="py-2.5 text-sm">
              <div className="font-medium break-words">{describe(r.op, data)}</div>
              <div className="num text-[11px] text-muted">{new Date(r.date).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })}</div>
              <p className="mt-0.5 text-xs break-words">{explainRefusal(r.code, r.message)}</p>
              <div className="mt-1.5">
                {asking === id ? (
                  confirm([id])
                ) : (
                  <span className="flex flex-wrap gap-2">
                    <Button size="sm" disabled={busy} onClick={() => void retry([id])}>
                      Reintentar
                    </Button>
                    <Button size="sm" variant="danger" disabled={busy} onClick={() => setAsking(id)}>
                      Descartar
                    </Button>
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2.5">
        {refused.length > 1 &&
          (asking === 'all' ? (
            confirm(all)
          ) : (
            <>
              <Button size="sm" disabled={busy} onClick={() => void retry(all)}>
                Reintentar todos
              </Button>
              <Button size="sm" variant="danger" disabled={busy} onClick={() => setAsking('all')}>
                Descartar todos
              </Button>
            </>
          ))}
        <Button size="sm" variant="ghost" onClick={() => downloadText(`personal-hub-cambios-rechazados-${toDateKey(new Date())}.json`, JSON.stringify(refused, null, 2))}>
          <Download className="size-3.5" /> Descargar JSON
        </Button>
      </div>
    </section>
  )
}
