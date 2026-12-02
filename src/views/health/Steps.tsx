import { useMemo, useState } from 'react'
import { Footprints, Pencil } from 'lucide-react'
import { LineChart } from '../../components/LineChart'
import { Button, Card, Empty, Field, Modal, ProgressBar, Stat } from '../../components/ui'
import { fromDateKey, toDateKey } from '../../lib/dates'
import { fmtKg, parseNum, profileOf, stepSummary } from '../../lib/health'
import { addDaysKey } from '../../lib/studyPlan'
import type { StepLog } from '../../lib/types'
import { useData } from '../../state/data'
import { Findings, long, short } from './parts'
import { RangePicker } from './Weight'

const n = (x: number) => Math.round(x).toLocaleString('es-ES')

export function StepsPanel({ onAdd }: { onAdd: () => void }) {
  const { data } = useData()
  const goal = profileOf(data.health_profile).step_goal
  const today = toDateKey(new Date())
  const s = useMemo(() => stepSummary(data.step_logs, today, goal), [data.step_logs, today, goal])
  const days = useMemo(() => [...data.step_logs].sort((a, b) => b.date.localeCompare(a.date)), [data.step_logs])
  const [range, setRange] = useState(30)
  const [all, setAll] = useState(false)
  const [editing, setEditing] = useState<StepLog | null>(null)

  if (!days.length)
    return (
      <Empty icon={<Footprints className="size-6 text-faint" />}>
        <p>Apunta los pasos y la distancia de cada día (los ves en el móvil o el reloj).</p>
        <Button className="mt-1" onClick={onAdd}>
          Añadir día
        </Button>
      </Empty>
    )

  const todayRow = days.find((d) => d.date === today)
  const from = addDaysKey(today, -range)
  const points = [...days].reverse().filter((d) => d.date >= from).map((d) => ({ x: fromDateKey(d.date).getTime(), y: d.steps, label: short(d.date), detail: d.distance_km !== null ? `${fmtKg(d.distance_km, 2)} km` : '' }))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Hoy"
          value={todayRow ? n(todayRow.steps) : '—'}
          hint={
            <span className="block">
              {todayRow?.distance_km != null ? `${fmtKg(todayRow.distance_km, 2)} km · ` : ''}objetivo {n(goal)}
              <ProgressBar className="mt-1.5" value={todayRow ? (todayRow.steps / goal) * 100 : 0} label="Pasos de hoy frente al objetivo" />
            </span>
          }
        />
        <Stat label="Media 7 días" value={s.avg7 !== null ? n(s.avg7) : '—'} hint={s.avg30 !== null ? `media 30 días: ${n(s.avg30)}` : undefined} />
        <Stat label="Objetivo cumplido" value={`${s.daysAtGoal7}/7`} hint="días de la última semana" />
        <Stat label="Distancia 7 días" value={`${fmtKg(s.km7)} km`} hint={s.stride ? `zancada media ${fmtKg(s.stride * 100, 0)} cm` : undefined} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3" title="Pasos por día" action={<RangePicker value={range} onChange={setRange} />}>
          {points.length > 1 ? <LineChart label="Pasos por día" points={points} format={n} reference={{ y: goal, label: `Objetivo ${n(goal)}` }} color="#059669" /> : <p className="text-sm text-muted">Con dos días en el periodo verás la curva.</p>}
        </Card>
        <Card className="lg:col-span-2" title="Cómo de activo eres">
          <Findings items={s.findings} />
        </Card>
      </div>

      <Card title={`Días (${days.length})`} action={days.length > 14 && <Button size="sm" variant="ghost" onClick={() => setAll(!all)}>{all ? 'Ver menos' : 'Ver todos'}</Button>} bodyClass="p-0">
        <ul className="divide-y divide-line">
          {days.slice(0, all ? undefined : 14).map((d) => (
            <li key={d.id} className="flex items-center gap-3 px-4 py-2 text-sm">
              <span className="min-w-0 flex-1">{long(d.date)}</span>
              <span className="num w-24 text-right font-medium">{n(d.steps)}</span>
              <span className="num w-20 text-right text-muted">{d.distance_km !== null ? `${fmtKg(d.distance_km, 2)} km` : '—'}</span>
              <span className={d.steps >= goal ? 'w-4 text-emerald-600' : 'w-4'}>{d.steps >= goal ? '✓' : ''}</span>
              <Button size="icon" variant="ghost" aria-label={`Editar pasos del ${long(d.date)}`} onClick={() => setEditing(d)}>
                <Pencil className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      </Card>
      {editing && <StepsModal log={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

export function StepsModal({ log, onClose }: { log: StepLog | null; onClose: () => void }) {
  const { data, create, update, remove } = useData()
  const [date, setDate] = useState(log?.date ?? toDateKey(new Date()))
  const [steps, setSteps] = useState(log ? String(log.steps) : '')
  const [km, setKm] = useState(log?.distance_km != null ? String(log.distance_km).replace('.', ',') : '')
  const st = parseNum(steps.replace(/\./g, ''))
  const d = parseNum(km)
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(date) && st !== null && st >= 0 && st <= 200000 && (d === null || (d >= 0 && d <= 300))
  const existing = !log ? data.step_logs.find((l) => l.date === date) : undefined
  async function save() {
    if (!ok) return
    const row = { date, steps: Math.round(st!), distance_km: d }
    const target = log ?? existing
    if (target) await update('step_logs', target.id, row)
    else await create('step_logs', row)
    onClose()
  }
  return (
    <Modal
      open
      onClose={onClose}
      title={log ? 'Editar día' : 'Pasos del día'}
      footer={
        <>
          {log && (
            <Button variant="danger" className="mr-auto" onClick={() => void remove('step_logs', log.id).then(onClose)}>
              Eliminar
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={!ok} onClick={() => void save()}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-3 gap-3">
        <Field label="Día">
          <input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Pasos">
          <input className="field num" inputMode="numeric" autoFocus value={steps} onChange={(e) => setSteps(e.target.value)} placeholder="8500" />
        </Field>
        <Field label="Distancia (km)">
          <input className="field num" inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} placeholder="6,2" />
        </Field>
      </div>
      {existing && <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">Ya hay pasos guardados para ese día ({n(existing.steps)}): se sustituirán.</p>}
    </Modal>
  )
}
