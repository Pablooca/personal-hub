import { ArrowRight, Languages, ListChecks } from 'lucide-react'
import type { ViewId } from '../../components/Shell'
import { Button, Card, Check, Empty, ProgressBar, cx } from '../../components/ui'
import { fmtMinutes, settingsOf, totals } from '../../lib/dailyPlan'
import { LANGUAGE_FLAGS, LANGUAGE_NAMES, PHASES, STATUS_LABELS, courseProgress, languageStatus, type Course } from '../../lib/languages'
import { useData } from '../../state/data'
import { useWeeklyQuota } from '../languages/parts'
import { lessonStates, useCourses, usePlanner, usePlannerActions } from '../../state/usePlanner'
import { SourceBadge } from '../daily/parts'

/** Today's blocks (Master + languages) with a quick checkbox and the minutes left. */
export function TodayPlanCard({ onNavigate }: { onNavigate: (v: ViewId) => void }) {
  const { week } = usePlanner()
  const { toggle } = usePlannerActions()
  const list = week.list.filter((e) => e.date === week.today)
  const t = totals(list)
  return (
    <Card
      className="lg:col-span-2"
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
        {week.exam.active && <span className="text-xs text-amber-700 dark:text-amber-400">Semana de exámenes: Idiomas al mínimo</span>}
      </div>
      {list.length === 0 ? (
        <Empty>Hoy no hay bloques: día libre.</Empty>
      ) : (
        <ul className="space-y-1.5">
          {list.map((e) => (
            <li key={e.key} className={cx('flex items-center gap-3 rounded-lg border border-l-[3px] border-line bg-surface-2 px-3 py-2', e.source === 'master' ? 'border-l-violet-500' : 'border-l-sky-500')}>
              <Check checked={e.done} onChange={(v) => void toggle(e, v)} label={`Completar ${e.title}`} />
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => onNavigate('daily')}>
                <span className={cx('block truncate text-sm', e.done && 'text-faint line-through')}>{e.title}</span>
                <span className="mt-0.5 flex items-center gap-1.5">
                  <SourceBadge e={e} />
                  <span className="num text-[11px] text-muted">{fmtMinutes(e.minutes)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

/** Hours studied this week (real minutes of the plan) against the weekly budget. */
export function WeekHours() {
  const { week } = usePlanner()
  const all = totals(week.list)
  const master = totals(week.list.filter((e) => e.source === 'master'))
  const pct = Math.min(100, (all.spent / Math.max(1, week.budget.total)) * 100)
  return (
    <div className="mb-4 rounded-lg border border-line bg-surface-2 px-3 py-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="text-muted">Esta semana</span>
        <span>
          <span className="num font-semibold">{fmtMinutes(all.spent)}</span>
          <span className="text-muted"> de {fmtMinutes(week.budget.total)} · Máster {fmtMinutes(master.spent)}</span>
        </span>
      </div>
      <ProgressBar className="mt-1.5" value={pct} label="Horas de estudio frente al objetivo semanal" />
    </div>
  )
}

/** Idiomas: active languages, progress by level A1–C1, writings and exams, and this week's quota. */
export function LanguagesSummaryCard({ onNavigate }: { onNavigate: (v: ViewId) => void }) {
  const courses = useCourses()
  const { data } = useData()
  const settings = settingsOf(data.planner_settings)
  const status = languageStatus(settings.language_phase, settings.language_status)
  const shown = (courses ?? []).filter((c) => status[c.language] !== 'waiting')
  const phase = PHASES.find((p) => p.n === settings.language_phase) ?? PHASES[0]
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <Languages className="size-4 text-cyan-600" /> Idiomas
        </span>
      }
      action={
        <Button size="sm" variant="ghost" onClick={() => onNavigate('languages')}>
          Idiomas <ArrowRight className="size-3.5" />
        </Button>
      }
    >
      <p className="mb-3 text-xs text-muted">{phase.title}</p>
      {!courses ? (
        <p className="text-sm text-muted">Cargando temario…</p>
      ) : shown.length === 0 ? (
        <Empty>Ningún idioma activo.</Empty>
      ) : (
        <ul className="space-y-4">
          {shown.map((c) => (
            <LanguageSummary key={c.language} course={c} status={STATUS_LABELS[status[c.language]]} />
          ))}
        </ul>
      )}
    </Card>
  )
}

function LanguageSummary({ course, status }: { course: Course; status: string }) {
  const { data } = useData()
  const quota = useWeeklyQuota(course.language)
  const p = courseProgress(course, lessonStates(data), data.language_writings.filter((w) => w.language === course.language))
  return (
    <li>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">
          {LANGUAGE_FLAGS[course.language]} {LANGUAGE_NAMES[course.language]} <span className="text-xs font-normal text-muted">· {status}</span>
        </span>
        <span className="num text-xs text-muted">
          {p.sectionsDone}/{p.sections} apartados · {p.decksDone} mazos
        </span>
      </div>
      <div className="mt-1.5 grid grid-cols-5 gap-1">
        {p.levels.map((l) => (
          <div key={l.level} className="text-center">
            <div className="h-1.5 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-accent" style={{ width: `${l.percent}%` }} />
            </div>
            <span className="num text-[10px] text-muted">
              {l.level} {l.percent}%
            </span>
          </div>
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">
        Redacciones: {p.writings}
        {p.average !== null ? ` (media ${p.average.toLocaleString('es-ES')}/10)` : ''} · Semana: {fmtMinutes(quota.done)} de {fmtMinutes(quota.planned)}
        {quota.minimumOk ? ' · mínimo cumplido ✓' : ` · mínimo: vocab ${quota.decks >= 1 ? '✓' : '✗'}, redacción ${quota.writings >= 1 ? '✓' : '✗'}`}
      </p>
    </li>
  )
}
