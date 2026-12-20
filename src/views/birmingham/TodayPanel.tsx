import { useMemo, useState } from 'react'
import { CalendarCheck, Lock, Plane, Trophy, Zap } from 'lucide-react'
import { Button, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import { addDaysKey } from '../../lib/studyPlan'
import { useData } from '../../state/data'
import { useBirmingham } from './context'
import { BIRMINGHAM_DAY1, DECK_LOCK, LIST_LOCK } from './shared'
import { CompareTable, PoolBar } from './TrainingPanel'

const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000)

/** The first screen: key dates, what I have played (no targets: I play when I can) and the testing pool comparison. */
export function TodayPanel({ onRegister }: { onRegister: () => void }) {
  const { data } = useData()
  const { from, ms } = useBirmingham()
  const today = toDateKey(new Date())
  const pool = data.tcg_decks.filter((d) => d.testing === 'active')
  const [compare, setCompare] = useState(true)
  const played = useMemo(() => {
    const week = addDaysKey(today, -6)
    let day = 0
    let last7 = 0
    let total = 0
    // Ladder games and tournament rounds count the same.
    for (const g of ms) {
      if (g.t.game !== 'tcg' || g.t.date < from || g.t.date > today) continue
      total++
      if (g.t.date >= week) last7++
      if (g.t.date === today) day++
    }
    return { day, last7, total }
  }, [ms, from, today])

  const milestones = [
    { date: DECK_LOCK, label: 'Mazo elegido', icon: Lock },
    { date: LIST_LOCK, label: 'Lista congelada', icon: CalendarCheck },
    { date: '2027-01-29', label: 'Viaje', icon: Plane },
    { date: BIRMINGHAM_DAY1, label: 'Day 1', icon: Trophy },
  ]

  return (
    <div className="space-y-4">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-line bg-surface p-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              ['Hoy', played.day],
              ['Últimos 7 días', played.last7],
              ['Desde el inicio', played.total],
            ].map(([label, n]) => (
              <div key={label} className="min-w-0">
                <div className="eyebrow truncate">{label}</div>
                <div className="num text-2xl font-semibold">{n}</div>
                <div className="text-[11px] text-muted">{n === 1 ? 'partida' : 'partidas'}</div>
              </div>
            ))}
          </div>
          <Button variant="primary" className="w-full" onClick={onRegister}>
            <Zap className="size-4" /> Registrar partida
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
      </div>

      <PoolBar compare={compare} onCompare={setCompare} />
      {pool.length > 1 && compare ? <CompareTable decks={pool} /> : pool.length === 1 ? <CompareTable decks={pool} /> : null}
    </div>
  )
}
