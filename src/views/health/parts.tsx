import { useState } from 'react'
import { Modal, Button, Field, cx } from '../../components/ui'
import { fromDateKey } from '../../lib/dates'
import { fmtDate } from '../../lib/format'
import { fmtHm, parseNum, profileOf, type Finding, type Level } from '../../lib/health'
import { useData } from '../../state/data'

export const short = (d: string) => fmtDate(fromDateKey(d), { day: 'numeric', month: 'short' })
export const long = (d: string) => fmtDate(fromDateKey(d), { weekday: 'short', day: 'numeric', month: 'short' })

export const LEVEL_DOT: Record<Level, string> = { good: 'bg-emerald-500', fair: 'bg-amber-500', poor: 'bg-rose-500', info: 'bg-sky-500' }
export const LEVEL_TEXT: Record<Level, string> = {
  good: 'text-emerald-700 dark:text-emerald-400',
  fair: 'text-amber-700 dark:text-amber-400',
  poor: 'text-rose-700 dark:text-rose-400',
  info: 'text-sky-700 dark:text-sky-400',
}

/** What the numbers mean, one line each with a coloured dot. */
export function Findings({ items }: { items: Finding[] }) {
  if (!items.length) return null
  return (
    <ul className="space-y-3">
      {items.map((f) => (
        <li key={f.title} className="flex gap-3">
          <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', LEVEL_DOT[f.level])} aria-hidden />
          <span className="min-w-0">
            <span className="block text-sm font-medium">{f.title}</span>
            <span className="block text-xs leading-relaxed text-muted">{f.text}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Hours + minutes typed in two boxes; '' when both are empty. */
export function DurationInput({ label, value, onChange }: { label: string; value: number | null; onChange: (m: number | null) => void }) {
  const [h, setH] = useState(value === null ? '' : String(Math.floor(value / 60)))
  const [m, setM] = useState(value === null ? '' : String(value % 60))
  const emit = (hh: string, mm: string) => {
    if (!hh.trim() && !mm.trim()) return onChange(null)
    const a = Number(hh || 0)
    const b = Number(mm || 0)
    onChange(Number.isFinite(a) && Number.isFinite(b) && a >= 0 && b >= 0 ? Math.round(a * 60 + b) : null)
  }
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-1.5">
        <input className="field num w-16" inputMode="numeric" aria-label={`${label}: horas`} value={h} placeholder="0" onChange={(e) => (setH(e.target.value), emit(e.target.value, m))} />
        <span className="text-xs text-muted">h</span>
        <input className="field num w-16" inputMode="numeric" aria-label={`${label}: minutos`} value={m} placeholder="0" onChange={(e) => (setM(e.target.value), emit(h, e.target.value))} />
        <span className="text-xs text-muted">min</span>
      </div>
    </div>
  )
}

export function ProfileModal({ onClose }: { onClose: () => void }) {
  const { data, create, update } = useData()
  const p = profileOf(data.health_profile)
  const [height, setHeight] = useState(p.height_cm ? String(p.height_cm).replace('.', ',') : '')
  const [target, setTarget] = useState(p.target_weight ? String(p.target_weight).replace('.', ',') : '')
  const [steps, setSteps] = useState(String(p.step_goal))
  const [sleep, setSleep] = useState<number | null>(p.sleep_goal_minutes)
  const h = parseNum(height)
  const t = parseNum(target)
  const st = parseNum(steps)
  const ok = (h === null || (h >= 100 && h <= 250)) && (t === null || (t >= 30 && t <= 300)) && st !== null && st >= 1000 && st <= 50000 && sleep !== null && sleep >= 240 && sleep <= 720

  async function save() {
    if (!ok) return
    const row = { height_cm: h, target_weight: t, step_goal: Math.round(st!), sleep_goal_minutes: sleep! }
    if (p.id) await update('health_profile', p.id, row)
    else await create('health_profile', row)
    onClose()
  }
  return (
    <Modal
      open
      onClose={onClose}
      title="Perfil de salud"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={!ok} onClick={() => void save()}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Altura (cm)">
          <input className="field num" inputMode="decimal" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="175" />
        </Field>
        <Field label="Peso objetivo (kg, opcional)">
          <input className="field num" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="—" />
        </Field>
        <Field label="Pasos al día (objetivo)">
          <input className="field num" inputMode="numeric" value={steps} onChange={(e) => setSteps(e.target.value)} />
        </Field>
        <DurationInput label="Sueño por noche (objetivo)" value={sleep} onChange={setSleep} />
      </div>
      <p className="mt-3 text-xs text-muted">La altura se usa para el IMC. Objetivo de sueño: entre 7 y 9 h ({fmtHm(sleep)} ahora).</p>
    </Modal>
  )
}
