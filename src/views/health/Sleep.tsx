import { useMemo, useState } from 'react'
import { Moon, Pencil } from 'lucide-react'
import { LineChart } from '../../components/LineChart'
import { Button, Card, Empty, Field, Modal, Segmented, cx } from '../../components/ui'
import { fromDateKey, toDateKey } from '../../lib/dates'
import { fmtClock, fmtHm, fmtKg, nightReport, parseNum, profileOf, sleepPeriod, stages } from '../../lib/health'
import { addDaysKey } from '../../lib/studyPlan'
import type { SleepLog } from '../../lib/types'
import { useData } from '../../state/data'
import { DurationInput, Findings, LEVEL_TEXT, long, short } from './parts'
import { RangePicker } from './Weight'

const STAGE_COLORS = { deep: 'bg-indigo-600', light: 'bg-sky-400', rem: 'bg-violet-400' }

export function SleepPanel({ onAdd }: { onAdd: () => void }) {
  const { data } = useData()
  const profile = profileOf(data.health_profile)
  const goal = profile.sleep_goal_minutes
  const today = toDateKey(new Date())
  const nights = useMemo(() => [...data.sleep_logs].sort((a, b) => b.date.localeCompare(a.date)), [data.sleep_logs])
  const [selected, setSelected] = useState<string | null>(null)
  const [period, setPeriod] = useState<'7' | '30'>('7')
  const [range, setRange] = useState(30)
  const [all, setAll] = useState(false)
  const [editing, setEditing] = useState<SleepLog | null>(null)
  const night = nights.find((n) => n.id === selected) ?? nights[0] ?? null
  const report = useMemo(() => (night ? nightReport(night, data.sleep_logs, goal) : null), [night, data.sleep_logs, goal])
  const week = useMemo(() => sleepPeriod(data.sleep_logs, today, goal, Number(period)), [data.sleep_logs, today, goal, period])

  if (!night || !report)
    return (
      <Empty icon={<Moon className="size-6 text-faint" />}>
        <p>Registra tu primera noche para ver cómo duermes.</p>
        <Button className="mt-1" onClick={onAdd}>
          Añadir noche
        </Button>
      </Empty>
    )

  const from = addDaysKey(today, -range)
  const shown = [...nights].reverse().filter((n) => n.date >= from)
  const pt = (n: SleepLog, y: number, detail = '') => ({ x: fromDateKey(n.date).getTime(), y, label: short(n.date), detail })
  const st = stages(night)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card
          className="lg:col-span-3"
          title={night === nights[0] ? `Última noche · ${long(night.date)}` : `Noche del ${long(night.date)}`}
          action={
            <Button size="sm" variant="ghost" onClick={() => setEditing(night)}>
              <Pencil className="size-3.5" /> Editar
            </Button>
          }
        >
          <div className="flex flex-wrap items-center gap-5">
            <div className="text-center">
              <div className={cx('num text-4xl font-semibold', LEVEL_TEXT[report.level])}>{report.score}</div>
              <div className="text-xs text-muted">{report.label} · de 100</div>
            </div>
            <dl className="grid flex-1 grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
              <Fact label="Dormido" value={fmtHm(night.total_minutes)} />
              <Fact label="En la cama" value={night.bedtime && night.wake_time ? `${night.bedtime}–${night.wake_time}` : '—'} />
              <Fact label="Pulso reposo" value={night.resting_hr !== null ? `${night.resting_hr} ppm` : '—'} />
              <Fact label="Respiración" value={night.avg_breath !== null ? `${fmtKg(night.avg_breath)} rpm` : '—'} />
            </dl>
          </div>
          {st.deep !== null && st.light !== null && st.rem !== null && (
            <div className="mt-4">
              <div className="flex h-3 overflow-hidden rounded-full bg-line" role="img" aria-label={`Profundo ${Math.round(st.deep)} %, ligero ${Math.round(st.light)} %, REM ${Math.round(st.rem)} %`}>
                <div className={STAGE_COLORS.deep} style={{ width: `${st.deep}%` }} />
                <div className={STAGE_COLORS.light} style={{ width: `${st.light}%` }} />
                <div className={STAGE_COLORS.rem} style={{ width: `${st.rem}%` }} />
              </div>
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                <Legend color={STAGE_COLORS.deep} label={`Profundo ${fmtHm(night.deep_minutes)} · ${Math.round(st.deep)} %`} />
                <Legend color={STAGE_COLORS.light} label={`Ligero ${fmtHm(night.light_minutes)} · ${Math.round(st.light)} %`} />
                <Legend color={STAGE_COLORS.rem} label={`REM ${fmtHm(night.rem_minutes)} · ${Math.round(st.rem)} %`} />
              </div>
            </div>
          )}
          <div className="mt-4 border-t border-line pt-4">
            <Findings items={report.findings} />
          </div>
        </Card>

        <Card className="lg:col-span-2" title="Cómo duermes" action={<Segmented value={period} onChange={setPeriod} options={[{ value: '7', label: '7 días' }, { value: '30', label: '30 días' }]} />}>
          {week.nights ? (
            <>
              <div className="mb-4 grid grid-cols-2 gap-2 text-sm">
                <Fact label="Noches" value={String(week.nights)} />
                <Fact label="Nota media" value={week.avgScore !== null ? String(Math.round(week.avgScore)) : '—'} />
                <Fact label="Acostarte" value={week.avgBedtime !== null ? fmtClock(week.avgBedtime) : '—'} />
                <Fact label="Levantarte" value={week.avgWake !== null ? fmtClock(week.avgWake) : '—'} />
              </div>
              <Findings items={week.findings} />
            </>
          ) : (
            <p className="text-sm text-muted">No hay noches registradas en este periodo.</p>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Horas dormidas" action={<RangePicker value={range} onChange={setRange} />}>
          {shown.length > 1 ? <LineChart label="Horas dormidas" points={shown.map((n) => pt(n, n.total_minutes, `nota ${nightReport(n, data.sleep_logs, goal).score}`))} format={fmtHm} reference={{ y: goal, label: `Objetivo ${fmtHm(goal)}` }} color="#4f46e5" /> : <p className="text-sm text-muted">Con dos noches en el periodo verás la curva.</p>}
        </Card>
        <Card title="Pulso en reposo">
          {shown.filter((n) => n.resting_hr !== null).length > 1 ? (
            <LineChart label="Pulso en reposo" points={shown.filter((n) => n.resting_hr !== null).map((n) => pt(n, n.resting_hr!, n.avg_breath !== null ? `${fmtKg(n.avg_breath)} rpm` : ''))} format={(y) => `${Math.round(y)} ppm`} color="#e11d48" />
          ) : (
            <p className="text-sm text-muted">Anota el pulso en reposo para ver cómo te recuperas.</p>
          )}
          <p className="mt-2 text-xs text-muted">Si sube varios días seguidos respecto a tu habitual, el cuerpo no se está recuperando: descansa más o baja la intensidad.</p>
        </Card>
      </div>

      <Card title={`Noches (${nights.length})`} action={nights.length > 14 && <Button size="sm" variant="ghost" onClick={() => setAll(!all)}>{all ? 'Ver menos' : 'Ver todos'}</Button>} bodyClass="p-0">
        <ul className="divide-y divide-line">
          {nights.slice(0, all ? undefined : 14).map((n) => {
            const r = nightReport(n, data.sleep_logs, goal)
            return (
              <li key={n.id}>
                <button type="button" onClick={() => setSelected(n.id)} className={cx('flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition hover:bg-surface-2', n.id === night.id && 'bg-accent/5')}>
                  <span className={cx('num w-8 text-center font-semibold', LEVEL_TEXT[r.level])}>{r.score}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{long(n.date)}</span>
                    <span className="block text-xs text-muted">
                      {n.bedtime || '—'}–{n.wake_time || '—'}
                      {n.deep_minutes !== null && ` · profundo ${fmtHm(n.deep_minutes)}`}
                      {n.rem_minutes !== null && ` · REM ${fmtHm(n.rem_minutes)}`}
                      {n.resting_hr !== null && ` · ${n.resting_hr} ppm`}
                    </span>
                  </span>
                  <span className="num font-medium">{fmtHm(n.total_minutes)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </Card>
      {editing && <SleepModal log={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="eyebrow">{label}</dt>
    <dd className="num mt-0.5 font-semibold whitespace-nowrap">{value}</dd>
  </div>
)
const Legend = ({ color, label }: { color: string; label: string }) => (
  <span className="flex items-center gap-1.5">
    <span className={cx('size-2.5 rounded-sm', color)} aria-hidden />
    {label}
  </span>
)

export function SleepModal({ log, onClose }: { log: SleepLog | null; onClose: () => void }) {
  const { data, create, update, remove } = useData()
  const [date, setDate] = useState(log?.date ?? toDateKey(new Date()))
  const [total, setTotal] = useState<number | null>(log?.total_minutes ?? null)
  const [deep, setDeep] = useState<number | null>(log?.deep_minutes ?? null)
  const [light, setLight] = useState<number | null>(log?.light_minutes ?? null)
  const [rem, setRem] = useState<number | null>(log?.rem_minutes ?? null)
  const [bedtime, setBedtime] = useState(log?.bedtime ?? '')
  const [wake, setWake] = useState(log?.wake_time ?? '')
  const [hr, setHr] = useState(log?.resting_hr != null ? String(log.resting_hr) : '')
  const [avgBr, setAvgBr] = useState(log?.avg_breath != null ? String(log.avg_breath).replace('.', ',') : '')
  const [minBr, setMinBr] = useState(log?.min_breath != null ? String(log.min_breath).replace('.', ',') : '')
  const [notes, setNotes] = useState(log?.notes ?? '')
  const [formKey, setFormKey] = useState(0)

  const sum = deep !== null && light !== null && rem !== null ? deep + light + rem : null
  const minutes = total ?? sum
  const hrN = parseNum(hr)
  const a = parseNum(avgBr)
  const m = parseNum(minBr)
  const inRange = (v: number | null, lo: number, hi: number) => v === null || (v >= lo && v <= hi)
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(date) && minutes !== null && minutes > 0 && minutes <= 1440 && inRange(hrN, 20, 200) && inRange(a, 3, 60) && inRange(m, 3, 60)
  const existing = !log ? data.sleep_logs.find((l) => l.date === date) : undefined

  async function save() {
    if (!ok) return
    const row = { date, total_minutes: minutes!, deep_minutes: deep, light_minutes: light, rem_minutes: rem, bedtime, wake_time: wake, resting_hr: hrN === null ? null : Math.round(hrN), avg_breath: a, min_breath: m, notes: notes.trim() }
    const target = log ?? existing
    if (target) await update('sleep_logs', target.id, row)
    else await create('sleep_logs', row)
    onClose()
  }
  return (
    <Modal
      open
      onClose={onClose}
      title={log ? 'Editar noche' : 'Nueva noche'}
      footer={
        <>
          {log && (
            <Button variant="danger" className="mr-auto" onClick={() => void remove('sleep_logs', log.id).then(onClose)}>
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
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <Field label="Día (al levantarte)">
            <input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Me acosté">
            <input type="time" className="field" value={bedtime} onChange={(e) => setBedtime(e.target.value)} />
          </Field>
          <Field label="Me levanté">
            <input type="time" className="field" value={wake} onChange={(e) => setWake(e.target.value)} />
          </Field>
        </div>
        {existing && <p className="text-xs text-amber-700 dark:text-amber-400">Ya hay una noche guardada para ese día: se sustituirá por esta.</p>}
        <div key={formKey} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <DurationInput label="Tiempo dormido" value={total} onChange={setTotal} />
          <DurationInput label="Sueño profundo" value={deep} onChange={setDeep} />
          <DurationInput label="Sueño ligero" value={light} onChange={setLight} />
          <DurationInput label="Sueño REM" value={rem} onChange={setRem} />
        </div>
        {sum !== null && total !== null && Math.abs(sum - total) > 5 && (
          <p className="text-xs text-muted">
            Profundo + ligero + REM suman {fmtHm(sum)} y has puesto {fmtHm(total)} dormido.{' '}
            <button type="button" className="font-medium text-accent underline" onClick={() => (setTotal(sum), setFormKey((k) => k + 1))}>
              Usar la suma
            </button>
          </p>
        )}
        {total === null && sum !== null && <p className="text-xs text-muted">Tiempo dormido: se usará la suma de las fases ({fmtHm(sum)}).</p>}
        <div className="grid grid-cols-3 gap-3">
          <Field label="Pulso reposo (ppm)">
            <input className="field num" inputMode="numeric" value={hr} onChange={(e) => setHr(e.target.value)} placeholder="55" />
          </Field>
          <Field label="Respiración media">
            <input className="field num" inputMode="decimal" value={avgBr} onChange={(e) => setAvgBr(e.target.value)} placeholder="14,5" />
          </Field>
          <Field label="Respiración mínima">
            <input className="field num" inputMode="decimal" value={minBr} onChange={(e) => setMinBr(e.target.value)} placeholder="12" />
          </Field>
        </div>
        <Field label="Nota (opcional)">
          <input className="field" value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} placeholder="p. ej. cena tarde, café por la tarde…" />
        </Field>
      </div>
    </Modal>
  )
}
