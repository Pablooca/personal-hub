/**
 * Summary cards fed straight from the live dataset: the Master (exams,
 * deliveries and progress per subject) and a KPI strip of the other modules.
 */
import { useMemo, type ReactNode } from 'react'
import { ArrowRight, Footprints, GraduationCap, HeartPulse, Swords, Clock, FolderKanban } from 'lucide-react'
import type { ViewId } from '../../components/Shell'
import { Button, Card, Empty, ProgressBar, cx } from '../../components/ui'
import { daysUntil, fromDateKey, monthKey, startOfWeek, toDateKey } from '../../lib/dates'
import { fmtDate } from '../../lib/format'
import { fmtHm, fmtKg, fmtSigned, nightReport, profileOf, weightRows } from '../../lib/health'
import { fmtKm } from '../../lib/running'
import { matchesOf, recordText, tally, winRate } from '../../lib/pokemon/stats'
import { SEASON } from '../../lib/pokemon/season'
import { topicProgress } from '../../lib/studyPlan'
import { fmtHours } from '../../lib/worklog'
import { useData } from '../../state/data'
import { useNav } from '../../state/nav'

const inDays = (n: number) => (n <= 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} días`)

/** Exams and deliveries coming up and how far each subject in progress has gone. */
export function AcademicCard({ onNavigate, hours }: { onNavigate: (v: ViewId) => void; hours?: ReactNode }) {
  const { data } = useData()
  const { open } = useNav()
  const today = toDateKey(new Date())

  const deadlines = useMemo(() => {
    const subjects = new Map(data.study_subjects.map((s) => [s.id, s]))
    return data.study_assessments
      .filter((a) => !a.is_done && a.due_at && toDateKey(new Date(a.due_at)) >= today)
      .sort((a, b) => a.due_at!.localeCompare(b.due_at!))
      .slice(0, 4)
      .map((a) => ({ a, subject: subjects.get(a.subject_id) }))
  }, [data.study_assessments, data.study_subjects, today])

  const subjects = useMemo(
    () =>
      data.study_subjects
        .filter((s) => s.status === 'in_progress')
        .map((s) => ({ s, p: topicProgress(data.study_topics.filter((t) => t.subject_id === s.id), today) }))
        .filter((x) => x.p.total > 0)
        .sort((a, b) => a.p.percent - b.p.percent),
    [data.study_subjects, data.study_topics, today],
  )

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <GraduationCap className="size-4 text-violet-500" /> Máster
        </span>
      }
      action={
        <Button size="sm" variant="ghost" onClick={() => onNavigate('studies')}>
          Estudios <ArrowRight className="size-3.5" />
        </Button>
      }
    >
      {hours}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="min-w-0">
          <div className="eyebrow mb-2">Próximos exámenes y entregas</div>
          {deadlines.length === 0 ? (
            <Empty>Nada pendiente con fecha.</Empty>
          ) : (
            <ul className="space-y-1.5">
              {deadlines.map(({ a, subject }) => {
                const n = daysUntil(toDateKey(new Date(a.due_at!)))
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => subject && open({ kind: 'subject', id: subject.id })}
                      className="flex w-full items-center gap-3 rounded-lg border border-line bg-surface-2 px-3 py-2 text-left transition hover:border-line-strong"
                    >
                      <span className={cx('h-7 w-1 shrink-0 rounded-full', a.kind === 'exam' ? 'bg-violet-500' : 'bg-sky-500')} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{a.name}</span>
                        <span className="block truncate text-[11px] text-muted">
                          {a.kind === 'exam' ? 'Examen' : 'Entrega'} · {subject?.name ?? 'Asignatura'}
                        </span>
                      </span>
                      <span className={cx('num shrink-0 text-xs', n <= 3 ? 'font-semibold text-amber-700 dark:text-amber-400' : 'text-muted')}>
                        {fmtDate(new Date(a.due_at!), { day: 'numeric', month: 'short' })} · {inDays(n)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        <div className="min-w-0">
          <div className="eyebrow mb-2">Progreso por asignatura</div>
          {subjects.length === 0 ? (
            <Empty>Añade los temas de tus asignaturas para seguir su avance.</Empty>
          ) : (
            <ul className="space-y-2.5">
              {subjects.slice(0, 6).map(({ s, p }) => (
                <li key={s.id}>
                  <button type="button" className="block w-full text-left" onClick={() => open({ kind: 'subject', id: s.id })}>
                    <span className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="truncate">{s.name}</span>
                      <span className="num shrink-0 text-xs text-muted">
                        {p.studied}/{p.total} temas{p.due ? ` · ${p.due} a repasar` : ''} · {p.percent}%
                      </span>
                    </span>
                    <ProgressBar className="mt-1" value={p.percent} label={`Progreso de ${s.name}`} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  )
}

function Kpi({ icon, label, value, detail, onClick }: { icon: ReactNode; label: string; value: ReactNode; detail: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-w-0 items-start gap-3 rounded-lg border border-line bg-surface-2 p-3 text-left transition hover:border-line-strong">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span className="min-w-0">
        <span className="eyebrow block">{label}</span>
        <span className="num mt-0.5 block text-lg font-semibold">{value}</span>
        <span className="block truncate text-xs text-muted">{detail}</span>
      </span>
    </button>
  )
}

/** One live KPI per module that has data. */
export function ModulesCard({ onNavigate }: { onNavigate: (v: ViewId) => void }) {
  const { data } = useData()
  const now = new Date()
  const today = toDateKey(now)
  const week = toDateKey(startOfWeek(now))
  const ym = monthKey(now)

  const kpis = useMemo(() => {
    const out: ReactNode[] = []
    // Projects
    const active = data.projects.filter((p) => p.status === 'in_progress' || p.status === 'review')
    if (data.projects.length) {
      const open = data.project_tasks.filter((t) => !t.is_done && t.project_id && active.some((p) => p.id === t.project_id)).length
      const avg = active.length ? Math.round(active.reduce((a, p) => a + p.progress, 0) / active.length) : 0
      out.push(<Kpi key="projects" icon={<FolderKanban className="size-4 text-teal-500" />} label="Proyectos" value={`${active.length} activos`} detail={`${avg}% de avance medio · ${open} tareas abiertas`} onClick={() => onNavigate('projects')} />)
    }
    // Running
    if (data.runs.length || data.race_goals.length) {
      const km = (from: string) => data.runs.filter((r) => r.date >= from && r.date <= today).reduce((a, r) => a + r.distance_km, 0)
      const race = data.race_goals.filter((g) => g.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0]
      out.push(
        <Kpi
          key="running"
          icon={<Footprints className="size-4 text-rose-500" />}
          label="Running"
          value={`${fmtKm(km(week))} km`}
          detail={`esta semana · ${fmtKm(km(`${ym}-01`))} km en el mes${race ? ` · ${race.name} ${inDays(daysUntil(race.date))}` : ''}`}
          onClick={() => onNavigate('running')}
        />,
      )
    }
    // Pokémon (current season)
    const season = data.tournaments.filter((t) => t.date >= SEASON.from && t.date <= SEASON.to)
    if (season.length || data.pokemon_matches.length) {
      const ids = new Set(season.map((t) => t.id))
      const t = tally(matchesOf(season, data.tournament_rounds.filter((r) => ids.has(r.tournament_id)), data.pokemon_matches.filter((m) => m.date >= SEASON.from && m.date <= SEASON.to)))
      const rate = winRate(t)
      const next = data.tournaments.filter((x) => x.date >= today && x.status !== 'finished' && x.status !== 'dropped').sort((a, b) => a.date.localeCompare(b.date))[0]
      out.push(
        <Kpi
          key="pokemon"
          icon={<Swords className="size-4 text-yellow-500" />}
          label={`Pokémon · temporada ${SEASON.name}`}
          value={recordText(t)}
          detail={`${rate === null ? 'sin partidas' : `${Math.round(rate)}% de victorias`} · ${season.length} torneos${next ? ` · próximo ${fmtDate(fromDateKey(next.date), { day: 'numeric', month: 'short' })}` : ''}`}
          onClick={() => onNavigate('pokemon')}
        />,
      )
    }
    // Health: last weigh-in, last night and steps
    if (data.weight_logs.length || data.sleep_logs.length || data.step_logs.length) {
      const profile = profileOf(data.health_profile)
      const w = weightRows(data.weight_logs, profile.height_cm).at(-1)
      const night = [...data.sleep_logs].sort((a, b) => b.date.localeCompare(a.date))[0]
      const steps = data.step_logs.filter((s) => s.date > toDateKey(new Date(now.getTime() - 7 * 86_400_000)) && s.date <= today)
      const avg = steps.length ? Math.round(steps.reduce((a, s) => a + s.steps, 0) / steps.length) : null
      const parts = [
        night ? `sueño ${fmtHm(night.total_minutes)} (nota ${nightReport(night, data.sleep_logs, profile.sleep_goal_minutes).score})` : null,
        avg !== null ? `${avg.toLocaleString('es-ES')} pasos/día` : null,
        w?.bmi != null ? `IMC ${fmtKg(w.bmi)}` : null,
      ].filter(Boolean)
      out.push(
        <Kpi
          key="health"
          icon={<HeartPulse className="size-4 text-pink-500" />}
          label="Salud"
          value={w ? `${fmtKg(w.log.weight_kg)} kg${w.delta !== null ? ` (${fmtSigned(w.delta)})` : ''}` : night ? fmtHm(night.total_minutes) : `${avg?.toLocaleString('es-ES')} pasos`}
          detail={parts.join(' · ')}
          onClick={() => onNavigate('health')}
        />,
      )
    }
    // Worked hours (month)
    if (data.work_logs.length) {
      const month = data.work_logs.filter((w) => w.date.startsWith(ym))
      const h = month.reduce((a, w) => a + w.hours, 0)
      const days = new Set(month.map((w) => w.date)).size
      out.push(<Kpi key="hours" icon={<Clock className="size-4 text-amber-500" />} label="Horas trabajadas" value={fmtHours(h)} detail={`este mes · ${days} ${days === 1 ? 'día' : 'días'} registrados`} onClick={() => onNavigate('hours')} />)
    }
    return out
  }, [data, today, week, ym, onNavigate])

  if (!kpis.length) return null
  return (
    <Card className="lg:col-span-3" title="Resto de módulos">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">{kpis}</div>
    </Card>
  )
}
