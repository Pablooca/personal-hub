import { useMemo, useState } from 'react'
import { Pencil, Scale } from 'lucide-react'
import { LineChart } from '../../components/LineChart'
import { Button, Card, Empty, Field, Modal, Stat, cx } from '../../components/ui'
import { fromDateKey, toDateKey, toTimeValue } from '../../lib/dates'
import { bmiCategory, dailyWeights, fmtKg, fmtSigned, parseNum, profileOf, weightRows, weightSummary } from '../../lib/health'
import { addDaysKey } from '../../lib/studyPlan'
import type { WeightLog } from '../../lib/types'
import { useData } from '../../state/data'
import { Findings, LEVEL_TEXT, long, short } from './parts'

const deltaTone = (d: number | null) => (d === null || Math.abs(d) < 0.05 ? 'text-muted' : d < 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400')

export function WeightPanel({ onAdd }: { onAdd: () => void }) {
  const { data } = useData()
  const profile = profileOf(data.health_profile)
  const s = useMemo(() => weightSummary(data.weight_logs, profile), [data.weight_logs, profile])
  const rows = useMemo(() => weightRows(data.weight_logs, profile.height_cm).reverse(), [data.weight_logs, profile.height_cm])
  const [range, setRange] = useState(90)
  const [all, setAll] = useState(false)
  const [editing, setEditing] = useState<WeightLog | null>(null)
  const last = s.last

  if (!last)
    return (
      <Empty icon={<Scale className="size-6 text-faint" />}>
        <p>Registra tu primer pesaje para ver el cambio, el IMC y la tendencia.</p>
        <Button className="mt-1" onClick={onAdd}>
          Añadir pesaje
        </Button>
      </Empty>
    )

  const from = addDaysKey(toDateKey(new Date()), -range)
  const points = dailyWeights(data.weight_logs)
    .filter((d) => d.date >= from)
    .map((d) => ({ x: fromDateKey(d.date).getTime(), y: d.kg, label: short(d.date), detail: '' }))
  const cat = last.bmi !== null ? bmiCategory(last.bmi) : null

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Último peso" value={`${fmtKg(last.log.weight_kg)} kg`} hint={<span>{long(last.log.date)}{last.log.time && ` · ${last.log.time}`}{last.delta !== null && <span className={cx('ml-1 font-medium', deltaTone(last.delta))}>{fmtSigned(last.delta)} kg</span>}</span>} />
        <Stat label="IMC" value={last.bmi !== null ? fmtKg(last.bmi) : '—'} tone={cat ? LEVEL_TEXT[cat.level] : undefined} hint={cat ? cat.label : 'Añade tu altura en Perfil'} />
        <Stat label="7 días" value={s.change7 !== null ? `${fmtSigned(s.change7)} kg` : '—'} tone={deltaTone(s.change7)} hint={s.avg7 !== null ? `media ${fmtKg(s.avg7)} kg` : undefined} />
        <Stat label="30 días" value={s.change30 !== null ? `${fmtSigned(s.change30)} kg` : '—'} tone={deltaTone(s.change30)} hint={s.trend !== null ? `tendencia ${fmtSigned(s.trend, 2)} kg/sem` : 'sin datos suficientes'} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3" title="Evolución" action={<RangePicker value={range} onChange={setRange} />}>
          {points.length > 1 ? (
            <LineChart label="Peso" points={points} format={(y) => `${fmtKg(y)} kg`} reference={profile.target_weight ? { y: profile.target_weight, label: `Objetivo ${fmtKg(profile.target_weight)} kg` } : undefined} color="#0d9488" />
          ) : (
            <p className="text-sm text-muted">Con dos pesajes en este periodo verás la curva.</p>
          )}
          {s.min !== null && <p className="mt-2 text-xs text-muted">Mínimo {fmtKg(s.min)} kg · máximo {fmtKg(s.max!)} kg en todo tu registro.</p>}
        </Card>
        <Card className="lg:col-span-2" title="Cómo va tu peso">
          <Findings items={s.findings} />
        </Card>
      </div>

      <Card title={`Pesajes (${rows.length})`} action={rows.length > 14 && <Button size="sm" variant="ghost" onClick={() => setAll(!all)}>{all ? 'Ver menos' : 'Ver todos'}</Button>} bodyClass="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-line">
                <th className="px-4 py-2 font-medium">Día</th>
                <th className="px-2 py-2 font-medium">Hora</th>
                <th className="px-2 py-2 text-right font-medium">Peso</th>
                <th className="px-2 py-2 text-right font-medium">Cambio</th>
                <th className="px-2 py-2 text-right font-medium">IMC</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.slice(0, all ? undefined : 14).map((r) => (
                <tr key={r.log.id}>
                  <td className="px-4 py-2 whitespace-nowrap">{long(r.log.date)}</td>
                  <td className="num px-2 py-2 text-muted">{r.log.time || '—'}</td>
                  <td className="num px-2 py-2 text-right font-medium">{fmtKg(r.log.weight_kg)} kg</td>
                  <td className={cx('num px-2 py-2 text-right', deltaTone(r.delta))}>{r.delta === null ? '—' : fmtSigned(r.delta)}</td>
                  <td className="num px-2 py-2 text-right">{r.bmi !== null ? fmtKg(r.bmi) : '—'}</td>
                  <td className="pr-2">
                    <Button size="icon" variant="ghost" aria-label={`Editar pesaje del ${long(r.log.date)}`} onClick={() => setEditing(r.log)}>
                      <Pencil className="size-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {editing && <WeightModal log={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

export function RangePicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <select className="field h-8 w-auto py-0 text-xs" aria-label="Periodo" value={value} onChange={(e) => onChange(Number(e.target.value))}>
      <option value={30}>30 días</option>
      <option value={90}>3 meses</option>
      <option value={365}>1 año</option>
      <option value={36500}>Todo</option>
    </select>
  )
}

export function WeightModal({ log, onClose }: { log: WeightLog | null; onClose: () => void }) {
  const { data, create, update, remove } = useData()
  const now = new Date()
  const [date, setDate] = useState(log?.date ?? toDateKey(now))
  const [time, setTime] = useState(log?.time ?? toTimeValue(now))
  const [kg, setKg] = useState(log ? String(log.weight_kg).replace('.', ',') : '')
  const [notes, setNotes] = useState(log?.notes ?? '')
  const w = parseNum(kg)
  const ok = w !== null && w >= 20 && w <= 400 && /^\d{4}-\d{2}-\d{2}$/.test(date)
  // Preview of what will be computed.
  const profile = profileOf(data.health_profile)
  const prev = weightRows(data.weight_logs.filter((l) => l.id !== log?.id), null)
    .filter((r) => `${r.log.date} ${r.log.time}` < `${date} ${time}`)
    .at(-1)
  async function save() {
    if (!ok) return
    const row = { date, time: /^\d{2}:\d{2}$/.test(time) ? time : '', weight_kg: Math.round(w! * 100) / 100, notes: notes.trim() }
    if (log) await update('weight_logs', log.id, row)
    else await create('weight_logs', row)
    onClose()
  }
  return (
    <Modal
      open
      onClose={onClose}
      title={log ? 'Editar pesaje' : 'Nuevo pesaje'}
      footer={
        <>
          {log && (
            <Button variant="danger" className="mr-auto" onClick={() => void remove('weight_logs', log.id).then(onClose)}>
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
      <div className="grid grid-cols-2 gap-3">
        <Field label="Día">
          <input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Hora">
          <input type="time" className="field" value={time} onChange={(e) => setTime(e.target.value)} />
        </Field>
        <Field label="Peso (kg)" className="col-span-2">
          <input className="field num text-lg" inputMode="decimal" autoFocus value={kg} onChange={(e) => setKg(e.target.value)} placeholder="72,4" />
        </Field>
        <Field label="Nota (opcional)" className="col-span-2">
          <input className="field" value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} placeholder="p. ej. después de cenar fuera" />
        </Field>
      </div>
      {w !== null && (
        <p className="mt-3 text-xs text-muted">
          {prev ? (
            <>
              Cambio respecto al {short(prev.log.date)}: <span className={cx('font-medium', deltaTone(w - prev.log.weight_kg))}>{fmtSigned(w - prev.log.weight_kg)} kg</span>
            </>
          ) : (
            'Primer pesaje registrado.'
          )}
          {profile.height_cm && ` · IMC ${fmtKg(w / (profile.height_cm / 100) ** 2)}`}
        </p>
      )}
    </Modal>
  )
}
