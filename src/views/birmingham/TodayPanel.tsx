import { useMemo, useState } from 'react'
import { CalendarCheck, CheckCircle2, Circle, Lock, Plane, Plus, Trophy } from 'lucide-react'
import { Button, Card, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import { PHASES, DEFAULT_PLAN, trainingPlan, type PlanDay } from '../../lib/pokemon/trainingPlan'
import { useData } from '../../state/data'
import { useBirmingham } from './context'
import { BIRMINGHAM_DAY1, DECK_LOCK, LIST_LOCK, TRAINING_START } from './shared'
import { CompareTable, PoolBar } from './TrainingPanel'
import { Bar } from './ui'

const DONE_KEY = 'ph-bham-done'
const readDone = (): Record<string, number[]> => {
  try {
    return JSON.parse(localStorage.getItem(DONE_KEY) ?? '{}') as Record<string, number[]>
  } catch {
    return {}
  }
}
const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000)
const KIND_CLS: Record<PlanDay['kind'], string> = {
  ladder: 'border-line',
  long: 'border-accent/50',
  review: 'border-violet-500/40',
  light: 'border-line border-dashed',
  rest: 'border-line border-dashed',
  milestone: 'border-amber-500/60 bg-amber-500/5',
  travel: 'border-sky-500/40',
  event: 'border-rose-500/50 bg-rose-500/5',
}

/** The first screen: today's training goals, the week-by-week road map and the testing pool comparison. */
export function TodayPanel({ onRegister }: { onRegister: () => void }) {
  const { data } = useData()
  const { from, ms } = useBirmingham()
  const today = toDateKey(new Date())
  const pool = data.tcg_decks.filter((d) => d.testing === 'active')
  const plan = useMemo(() => trainingPlan(today < TRAINING_START ? today : TRAINING_START, { ...DEFAULT_PLAN, pool: Math.max(1, pool.length) }), [today, pool.length])
  const [picked, setPicked] = useState(today)
  const [all, setAll] = useState(false)
  const [compare, setCompare] = useState(true)
  const [done, setDone] = useState(readDone)
  const played = useMemo(() => {
    const m = new Map<string, number>()
    // Ladder games and tournament rounds count the same toward the day's volume.
    for (const g of ms) if (g.t.game === 'tcg' && g.t.date >= from) m.set(g.t.date, (m.get(g.t.date) ?? 0) + 1)
    return m
  }, [ms, from])
  const day = plan.find((d) => d.date === picked) ?? plan.find((d) => d.date >= today) ?? plan[0]
  const phase = PHASES[day.phase]
  const toggle = (i: number) => {
    const cur = new Set(done[day.date] ?? [])
    if (cur.has(i)) cur.delete(i)
    else cur.add(i)
    const next = { ...done, [day.date]: [...cur] }
    setDone(next)
    try {
      localStorage.setItem(DONE_KEY, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }

  // Weeks from Monday; the current one and the next are shown, the rest on demand.
  const weeks = useMemo(() => {
    const out: PlanDay[][] = []
    for (const d of plan) {
      const wd = (new Date(`${d.date}T12:00:00Z`).getUTCDay() + 6) % 7
      if (!out.length || wd === 0) out.push([])
      out.at(-1)!.push(d)
    }
    return out
  }, [plan])
  const nowIdx = Math.max(0, weeks.findIndex((w) => w.some((d) => d.date >= today)))
  const shownWeeks = all ? weeks : weeks.slice(nowIdx, nowIdx + 2)
  const gamesDone = played.get(day.date) ?? 0
  const totalPlanned = plan.filter((d) => d.date < today).reduce((a, d) => a + d.games, 0)
  const totalPlayed = [...played].filter(([d]) => d < today).reduce((a, [, n]) => a + n, 0)

  const milestones = [
    { date: DECK_LOCK, label: 'Mazo elegido', icon: Lock },
    { date: LIST_LOCK, label: 'Lista congelada', icon: CalendarCheck },
    { date: '2027-01-29', label: 'Viaje', icon: Plane },
    { date: BIRMINGHAM_DAY1, label: 'Day 1', icon: Trophy },
  ]

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card
          title={
            <span className="flex flex-wrap items-baseline gap-2">
              {day.date === today ? 'Hoy' : short(day.date)} · {day.title}
              <span className="text-xs font-normal text-accent">{phase.label}</span>
            </span>
          }
          action={
            day.date !== today ? (
              <Button size="sm" variant="ghost" onClick={() => setPicked(today)}>
                Volver a hoy
              </Button>
            ) : undefined
          }
        >
          <p className="mb-3 text-xs text-muted">{phase.goal}</p>
          {day.games > 0 && (
            <div className="mb-3">
              <div className="mb-1 flex items-baseline justify-between text-sm">
                <span>Partidas de ladder</span>
                <span className="num font-semibold">
                  {gamesDone}/{day.games}
                </span>
              </div>
              <Bar value={(gamesDone / day.games) * 100} tone={gamesDone >= day.games ? 'good' : 'accent'} />
            </div>
          )}
          <ul className="space-y-1.5">
            {day.tasks.map((t, i) => {
              const ok = (done[day.date] ?? []).includes(i)
              return (
                <li key={i}>
                  <button type="button" onClick={() => toggle(i)} aria-pressed={ok} className="flex w-full items-start gap-2 text-left text-sm">
                    {ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" /> : <Circle className="mt-0.5 size-4 shrink-0 text-faint" />}
                    <span className={cx(ok && 'text-muted line-through')}>{t}</span>
                  </button>
                </li>
              )
            })}
          </ul>
          {day.games > 0 && (
            <Button variant="primary" className="mt-4 w-full sm:w-auto" onClick={onRegister}>
              <Plus className="size-4" /> Registrar partida (pega el log de TCG Live)
            </Button>
          )}
        </Card>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {milestones.map((m) => {
              const n = dayDiff(today, m.date)
              return (
                <div key={m.date} className={cx('rounded-xl border p-2.5', n < 0 ? 'border-line bg-surface-2 text-muted' : 'border-line bg-surface')}>
                  <div className="eyebrow flex items-center gap-1">
                    <m.icon className="size-3.5" /> {m.label}
                  </div>
                  <div className="num text-sm font-semibold">{short(m.date)}</div>
                  <div className="text-[11px] text-muted">{n > 0 ? `en ${n} días` : n === 0 ? 'hoy' : 'hecho'}</div>
                </div>
              )
            })}
          </div>
          <div className="rounded-xl border border-line bg-surface p-3 text-sm">
            <div className="eyebrow">Volumen acumulado desde el inicio del entreno</div>
            <div className="num mt-1 text-xl font-semibold">
              {totalPlayed} <span className="text-sm font-normal text-muted">de {totalPlanned} planificadas hasta ayer</span>
            </div>
            <Bar className="mt-1.5" value={totalPlanned ? (totalPlayed / totalPlanned) * 100 : 0} tone={totalPlayed >= totalPlanned ? 'good' : 'accent'} />
          </div>
        </div>
      </div>

      <Card
        title="Hoja de ruta"
        action={
          <Button size="sm" variant="ghost" onClick={() => setAll((x) => !x)}>
            {all ? 'Solo estas semanas' : `Ver las ${weeks.length} semanas`}
          </Button>
        }
      >
        <div className="space-y-3">
          {shownWeeks.map((w) => (
            <div key={w[0].date}>
              <div className="mb-1 text-[11px] text-muted">
                Semana del {short(w[0].date)} · {PHASES[w[Math.min(3, w.length - 1)].phase].label} · {w.reduce((a, d) => a + d.games, 0)} partidas
              </div>
              <div className="grid grid-cols-7 gap-1">
                {w[0] && Array.from({ length: (new Date(`${w[0].date}T12:00:00Z`).getUTCDay() + 6) % 7 }, (_, k) => <span key={`pad${k}`} />)}
                {w.map((d) => {
                  const n = played.get(d.date) ?? 0
                  const past = d.date < today
                  return (
                    <button
                      key={d.date}
                      type="button"
                      onClick={() => setPicked(d.date)}
                      title={d.title}
                      className={cx('min-w-0 rounded-lg border p-1.5 text-left transition hover:border-line-strong', KIND_CLS[d.kind], d.date === day.date && 'ring-2 ring-accent', d.date === today && 'bg-accent/10', past && 'opacity-60')}
                    >
                      <span className="num block text-[10px] text-muted">{new Date(`${d.date}T12:00:00Z`).toLocaleDateString('es-ES', { weekday: 'narrow', day: 'numeric', timeZone: 'UTC' })}</span>
                      <span className="block truncate text-[11px] font-medium max-sm:hidden">{d.title}</span>
                      <span className={cx('num block text-[11px]', d.games && n >= d.games ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted')}>{d.games ? `${past || d.date === today ? `${n}/` : ''}${d.games}` : d.kind === 'event' ? '🏆' : '—'}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-muted">Pulsa un día para ver sus objetivos. El número es el volumen de ladder (hechas/objetivo). El ladder empareja al azar, así que el plan nunca te pide un rival concreto: los cruces que no te salgan los cubres con las Fichas.</p>
      </Card>

      <PoolBar compare={compare} onCompare={setCompare} />
      {pool.length > 1 && compare ? <CompareTable decks={pool} /> : pool.length === 1 ? <CompareTable decks={pool} /> : null}
    </div>
  )
}
