import { ArrowRight, ListChecks } from 'lucide-react'
import type { ViewId } from '../../components/Shell'
import { Button, Card, Check, ProgressBar, cx } from '../../components/ui'
import { fmtMinutes, totals } from '../../lib/dailyPlan'
import { usePlanner, usePlannerActions } from '../../state/usePlanner'
import { SourceBadge } from '../daily/parts'
import { SubjectLegend } from '../studies/SubjectLegend'
import { OpenTestButton } from '../studies/TestsPanel'
import { ShortList } from './ShortList'

/** Today's Master blocks with a quick checkbox and the minutes left. */
export function TodayPlanCard({ onNavigate }: { onNavigate: (v: ViewId) => void }) {
  const { week } = usePlanner()
  const { toggle } = usePlannerActions()
  const list = week.list.filter((e) => e.date === week.today)
  const t = totals(list)
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <ListChecks className="size-4 text-indigo-500" /> Plan Diario de hoy
        </span>
      }
      action={
        <Button size="sm" variant="ghost" onClick={() => onNavigate('daily')}>
          Plan Diario <ArrowRight className="size-3.5" />
        </Button>
      }
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span>
          <span className="num font-semibold">{fmtMinutes(t.done)}</span> <span className="text-muted">completados ·</span> <span className="num font-semibold">{fmtMinutes(t.pending)}</span> <span className="text-muted">pendientes</span>
        </span>
        {week.exam.active && <span className="text-xs text-amber-700 dark:text-amber-400">Semana de exámenes</span>}
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-muted">Hoy no hay bloques: día libre.</p>
      ) : (
        <ShortList
          max={4}
          rows={list.map((e) => (
            <li key={e.key} className={cx('flex items-center gap-3 rounded-lg border border-l-[3px] border-line bg-surface-2 px-3 py-2', e.source === 'master' ? 'border-l-violet-500' : 'border-l-sky-500')}>
              <Check checked={e.done} onChange={(v) => void toggle(e, v)} label={`Completar ${e.title}`} />
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => onNavigate('daily')}>
                <span className={cx('block truncate text-sm', e.done && 'text-faint line-through')}>{e.title}</span>
                <span className="mt-0.5 flex items-center gap-1.5">
                  <SourceBadge e={e} />
                  <span className="num text-[11px] text-muted">{fmtMinutes(e.minutes)}</span>
                </span>
              </button>
              {e.item && !e.done && <OpenTestButton item={e.item} />}
            </li>
          ))}
        />
      )}
      <SubjectLegend className="mt-2" ids={list.map((e) => e.subject_id)} />
    </Card>
  )
}

/** Minutes studied this week (real minutes of the plan) against what was planned. */
export function WeekHours() {
  const { week } = usePlanner()
  const all = totals(week.list)
  const pct = Math.min(100, (all.done / Math.max(1, all.planned)) * 100)
  return (
    <div className="mb-4 rounded-lg border border-line bg-surface-2 px-3 py-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="text-muted">Esta semana</span>
        <span>
          <span className="num font-semibold">{fmtMinutes(all.spent)}</span>
          <span className="text-muted"> invertidos · {fmtMinutes(all.done)} de {fmtMinutes(all.planned)} del plan</span>
        </span>
      </div>
      <ProgressBar className="mt-1.5" value={pct} label="Plan del Máster completado esta semana" />
    </div>
  )
}
