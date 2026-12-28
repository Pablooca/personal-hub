/**
 * Plan Diario: the Master's agenda, day by day. Languages are not planned here:
 * they go at their own pace from the Idiomas module.
 * Pure functions (dates are YYYY-MM-DD strings) so they can be unit-tested.
 *
 *  - entries: the blocks of a range, Master tasks (from the study plan) and
 *    hand-made Master blocks (daily_blocks) in one list.
 *  - rebalance: unfinished blocks of past days go to the days left this week
 *    (or next week when no day has room). No alerts: the plan just recalibrates.
 */
import { passStep } from './planner.ts'
import { addDaysKey, daysBetween, withSubject } from './studyPlan.ts'
import type { BlockSource, BlockTask, DailyBlock, LanguageId, PlanItemKind, PlannerSettings, StudyAssessment, StudyPlanItem } from './types.ts'

/** Hard cap: never more than 10 h a week. */
export const MAX_WEEKLY_MINUTES = 600
export const DEFAULT_PLANNER: Omit<PlannerSettings, 'id' | 'user_id' | 'created_at'> = {
  weekly_minutes: 390,
  max_daily_minutes: 90,
  study_days: [0, 1, 2, 3, 4, 5, 6],
  language_phase: 1,
  language_status: {},
}

/** Minutes a Master task takes when nothing else was recorded. */
export const MASTER_MINUTES: Record<PlanItemKind, number> = { study: 45, review: 25, test: 25, mock: 75, milestone: 10, goal: 0, buffer: 0, rest: 0 }
const MASTER_KINDS = new Set<PlanItemKind>(['study', 'review', 'test', 'mock', 'milestone'])
const KIND_TASK: Partial<Record<PlanItemKind, BlockTask>> = { study: 'study', review: 'review', test: 'test', mock: 'mock' }

export function settingsOf(rows: PlannerSettings[]): Omit<PlannerSettings, 'id' | 'user_id' | 'created_at'> & { id: string | null } {
  const r = rows[0]
  if (!r) return { ...DEFAULT_PLANNER, id: null }
  return {
    id: r.id,
    weekly_minutes: Math.min(MAX_WEEKLY_MINUTES, Math.max(30, r.weekly_minutes || DEFAULT_PLANNER.weekly_minutes)),
    max_daily_minutes: r.max_daily_minutes || DEFAULT_PLANNER.max_daily_minutes,
    study_days: Array.isArray(r.study_days) && r.study_days.length ? r.study_days : DEFAULT_PLANNER.study_days,
    language_phase: r.language_phase || 1,
    language_status: r.language_status ?? {},
  }
}
export type Settings = ReturnType<typeof settingsOf>

// ------------------------------------------------------------------ weeks
const toUtc = (k: string) => Date.UTC(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, Number(k.slice(8, 10)))
/** 0 = Monday … 6 = Sunday. */
export const weekdayIndex = (k: string) => (new Date(toUtc(k)).getUTCDay() + 6) % 7
export const weekStartKey = (k: string) => addDaysKey(k, -weekdayIndex(k))
export const weekKeys = (monday: string) => Array.from({ length: 7 }, (_, i) => addDaysKey(monday, i))
export const WEEKDAY_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

// ------------------------------------------------------------------ entries
export interface PlanEntry {
  key: string
  date: string
  source: BlockSource
  task: BlockTask
  title: string
  detail: string
  minutes: number
  spent: number
  done: boolean
  /** Master task of the study plan (its date and done state live there). */
  item: StudyPlanItem | null
  /** Own row: language / hand-made block, or the minutes of a Master task. */
  block: DailyBlock | null
  language: LanguageId | null
  lesson: string
  subject_id: string | null
}

/** Every block between `from` and `to` (inclusive), Master first within a day. */
/** `subjects` (id → code or name) puts the subject in front of titles that lack it, for display. */
export function entries(items: StudyPlanItem[], blocks: DailyBlock[], from: string, to: string, subjects?: Map<string, string>): PlanEntry[] {
  const named = (title: string, id: string | null) => (subjects && id ? withSubject(title, subjects.get(id)) : title)
  const mirror = new Map(blocks.filter((b) => b.plan_item_id).map((b) => [b.plan_item_id!, b]))
  const out: PlanEntry[] = []
  for (const i of items) {
    if (!MASTER_KINDS.has(i.kind) || i.date < from || i.date > to) continue
    const b = mirror.get(i.id) ?? null
    out.push({
      key: `item-${i.id}`,
      date: i.date,
      source: 'master',
      task: KIND_TASK[i.kind] ?? 'other',
      title: named(i.title, i.subject_id),
      detail: i.notes,
      minutes: b?.minutes ?? MASTER_MINUTES[i.kind],
      spent: b?.spent_minutes ?? 0,
      done: i.is_done,
      item: i,
      block: b,
      language: null,
      lesson: '',
      subject_id: i.subject_id,
    })
  }
  for (const b of blocks) {
    // Language blocks of the old unified plan are ignored: the plan is only the Master's.
    if (b.plan_item_id || b.source !== 'master' || b.date < from || b.date > to) continue
    out.push({ key: `block-${b.id}`, date: b.date, source: b.source, task: b.task, title: named(b.title, b.subject_id), detail: b.detail, minutes: b.minutes, spent: b.spent_minutes, done: b.is_done, item: null, block: b, language: b.language, lesson: b.lesson, subject_id: b.subject_id })
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.source === b.source ? 0 : a.source === 'master' ? -1 : 1) || (a.block?.created_at ?? a.item?.created_at ?? '').localeCompare(b.block?.created_at ?? b.item?.created_at ?? ''))
}

/** Minutes planned per day (only what is left to do counts as load). */
export function loadByDay(list: PlanEntry[]): Map<string, number> {
  const m = new Map<string, number>()
  for (const e of list) if (!e.done) m.set(e.date, (m.get(e.date) ?? 0) + e.minutes)
  return m
}

export interface DayTotals {
  planned: number
  done: number
  spent: number
  pending: number
}
export function totals(list: PlanEntry[]): DayTotals {
  const t: DayTotals = { planned: 0, done: 0, spent: 0, pending: 0 }
  for (const e of list) {
    t.planned += e.minutes
    t.spent += e.spent || (e.done ? e.minutes : 0)
    if (e.done) t.done += e.minutes
    else t.pending += e.minutes
  }
  return t
}

// ------------------------------------------------------------------ exams
export interface ExamPressure {
  /** An exam of the Master in this week or the next one. */
  active: boolean
  subjects: Set<string>
  next: StudyAssessment | null
}

/** Exams not yet sat between the start of the week and 13 days later. */
export function examPressure(assessments: StudyAssessment[], monday: string, localDay: (iso: string) => string): ExamPressure {
  const end = addDaysKey(monday, 13)
  const exams = assessments
    .filter((a) => a.kind === 'exam' && !a.is_done && a.due_at)
    .map((a) => ({ a, day: localDay(a.due_at!) }))
    .filter((x) => x.day >= monday && x.day <= end)
    .sort((x, y) => x.day.localeCompare(y.day))
  return { active: exams.length > 0, subjects: new Set(exams.map((x) => x.a.subject_id)), next: exams[0]?.a ?? null }
}

// ------------------------------------------------------------------ days
/** Days of a week a block can go to: available weekdays, never in the past. */
export function openDays(monday: string, today: string, studyDays: number[]): string[] {
  const days = weekKeys(monday).filter((d) => d >= today && studyDays.includes(weekdayIndex(d)))
  // Nothing available left (e.g. Sunday evening with Sundays off): today still works.
  return days.length ? days : weekKeys(monday).filter((d) => d >= today).slice(0, 1)
}

/** The day with the least load where it fits; if none fits, the least loaded one. */
export function pickDay(days: string[], load: Map<string, number>, minutes: number, maxDaily: number): string | null {
  if (!days.length) return null
  const fits = days.filter((d) => (load.get(d) ?? 0) + minutes <= maxDaily)
  const pool = fits.length ? fits : days
  return pool.reduce((best, d) => ((load.get(d) ?? 0) < (load.get(best) ?? 0) ? d : best))
}

// ------------------------------------------------------------------ rebalance
export interface BlockMove {
  entry: PlanEntry
  from: string
  to: string
}

/**
 * Unfinished blocks of days before today, to the days left this week with room;
 * when none has room, to next week. A Master task never goes past `limit`
 * (the end of its plan / the day before the exam): those stay where they are
 * and the Estudios planner handles them.
 */
export function rebalance(
  all: PlanEntry[],
  today: string,
  s: Pick<Settings, 'max_daily_minutes' | 'study_days'>,
  limit: (e: PlanEntry) => string | null,
  /** Already handled (first passes lined up again by `cascadeFirstPasses`), and the day of each topic's first pass: its other tasks go after it. */
  handled: { skip?: ReadonlySet<string>; floor?: ReadonlyMap<string, string> } = {},
): BlockMove[] {
  // Milestones mark a date: they are never moved.
  const late = all.filter((e) => !e.done && e.date < today && e.item?.kind !== 'milestone' && !(e.item && handled.skip?.has(e.item.id)))
  if (!late.length) return []
  const load = loadByDay(all.filter((e) => e.date >= today))
  const monday = weekStartKey(today)
  const thisWeek = openDays(monday, today, s.study_days)
  const nextWeek = openDays(addDaysKey(monday, 7), addDaysKey(monday, 7), s.study_days)
  // Topics per day: 1 first pass (one topic studied properly is 45–90 min), 2 when going over them again.
  const stepOf = (e: PlanEntry) => (e.item ? passStep(e.item) : null)
  const LIMIT = { vuelta: 1, later: 2 } as const
  const counts = { vuelta: new Map<string, number>(), later: new Map<string, number>() }
  for (const e of all) {
    const step = stepOf(e)
    if ((step === 'vuelta' || step === 'later') && e.date >= today && (!e.done || step === 'vuelta')) counts[step].set(e.date, (counts[step].get(e.date) ?? 0) + 1)
  }
  const moves: BlockMove[] = []
  for (const e of [...late].sort((a, b) => a.date.localeCompare(b.date) || (a.source === 'master' ? -1 : 1))) {
    const max = limit(e)
    const step = stepOf(e)
    const after = e.item?.topic_id ? handled.floor?.get(e.item.topic_id) : undefined
    const allowed = (d: string) => (!max || d <= max) && (!after || d > after) && (!(step === 'vuelta' || step === 'later') || (counts[step].get(d) ?? 0) < LIMIT[step])
    const fit = (days: string[]) => days.filter((d) => allowed(d) && (load.get(d) ?? 0) + e.minutes <= s.max_daily_minutes)
    const here = fit(thisWeek)
    const later = here.length ? [] : fit(nextWeek)
    const pool = here.length ? here : later.length ? later : thisWeek.filter(allowed)
    const to = pickDay(pool, load, e.minutes, Number.POSITIVE_INFINITY)
    if (!to) continue
    load.set(to, (load.get(to) ?? 0) + e.minutes)
    if (step === 'vuelta' || step === 'later') counts[step].set(to, (counts[step].get(to) ?? 0) + 1)
    moves.push({ entry: e, from: e.date, to })
  }
  return moves
}

/** "45 min" · "1 h 30 min" */
export function fmtMinutes(m: number): string {
  const r = Math.round(m)
  if (r < 60) return `${r} min`
  const h = Math.floor(r / 60)
  const rest = r % 60
  return rest ? `${h} h ${rest} min` : `${h} h`
}

/** Days from `a` to `b`, re-exported for the views. */
export { daysBetween }
