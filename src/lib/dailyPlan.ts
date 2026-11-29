/**
 * Plan Diario: one agenda for the Master and the languages.
 * Pure functions (dates are YYYY-MM-DD strings) so they can be unit-tested.
 *
 *  - entries: the blocks of a range, Master tasks (from the study plan) and
 *    language / hand-made blocks (daily_blocks) in one list.
 *  - weekBudget: how the weekly minutes are split, with the Master first in exam weeks.
 *  - planLanguageWeek: the language blocks of a week, spread over the days with room.
 *  - rebalance: unfinished blocks of past days go to the days left this week
 *    (or next week when no day has room). No alerts: the plan just recalibrates.
 */
import { addDaysKey, daysBetween } from './studyPlan.ts'
import type { BlockSource, BlockTask, DailyBlock, LanguageId, NewRow, PlanItemKind, PlannerSettings, StudyAssessment, StudyPlanItem } from './types.ts'

/** Hard cap: never more than 10 h a week. */
export const MAX_WEEKLY_MINUTES = 600
export const DEFAULT_PLANNER: Omit<PlannerSettings, 'id' | 'user_id' | 'created_at'> = {
  weekly_minutes: 390,
  max_daily_minutes: 90,
  study_days: [0, 1, 2, 3, 4, 5, 6],
  language_phase: 1,
  language_status: {},
}

/** The guaranteed language minimum of a week: one vocabulary topic + one short writing. */
export const LANGUAGE_MINIMUM = { vocab: 25, writing: 30 } as const
export const LANGUAGE_MINIMUM_TOTAL = LANGUAGE_MINIMUM.vocab + LANGUAGE_MINIMUM.writing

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
export function entries(items: StudyPlanItem[], blocks: DailyBlock[], from: string, to: string): PlanEntry[] {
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
      title: i.title,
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
    if (b.plan_item_id || b.date < from || b.date > to) continue
    out.push({ key: `block-${b.id}`, date: b.date, source: b.source, task: b.task, title: b.title, detail: b.detail, minutes: b.minutes, spent: b.spent_minutes, done: b.is_done, item: null, block: b, language: b.language, lesson: b.lesson, subject_id: b.subject_id })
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

export interface Budget {
  total: number
  master: number
  language: number
  exam: boolean
}

/**
 * The week's minutes: the Master takes what its plan asks for; languages get the
 * rest, never less than the guaranteed minimum, and exactly the minimum in exam weeks.
 */
export function weekBudget(s: Pick<Settings, 'weekly_minutes'>, masterMinutes: number, exam: boolean, anyLanguageActive: boolean): Budget {
  const total = Math.min(MAX_WEEKLY_MINUTES, s.weekly_minutes)
  if (!anyLanguageActive) return { total, master: masterMinutes, language: 0, exam }
  const language = exam ? LANGUAGE_MINIMUM_TOTAL : Math.max(LANGUAGE_MINIMUM_TOTAL, total - masterMinutes)
  return { total, master: masterMinutes, language, exam }
}

// ------------------------------------------------------------------ languages
export interface LanguageTask {
  language: LanguageId
  lesson: string
  task: Extract<BlockTask, 'grammar' | 'vocab' | 'writing' | 'review' | 'test'>
  title: string
  detail: string
  minutes: number
}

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

/**
 * Language blocks of a week. `queue` = next tasks of the active languages in
 * order (main language first); `maintenance` = one review per language in maintenance.
 * Exam weeks get the minimum: one vocabulary topic and a short writing.
 */
export function planLanguageWeek(args: {
  monday: string
  today: string
  settings: Pick<Settings, 'max_daily_minutes' | 'study_days'>
  budget: Budget
  queue: LanguageTask[]
  maintenance: LanguageTask[]
  load: Map<string, number>
}): NewRow<'daily_blocks'>[] {
  const { monday, today, settings, budget, queue, maintenance } = args
  if (budget.language <= 0 || (!queue.length && !maintenance.length)) return []
  const days = openDays(monday, today, settings.study_days)
  // Planning mid-week: only the share of the days left, and never more than the room they have.
  const room = days.reduce((a, d) => a + Math.max(0, settings.max_daily_minutes - (args.load.get(d) ?? 0)), 0)
  const share = Math.min(1, days.length / Math.max(1, settings.study_days.length))
  const fullWeek = days.length >= 3
  let target = Math.min(Math.round(budget.language * share), room)
  if (fullWeek) target = Math.max(target, Math.min(budget.language, LANGUAGE_MINIMUM_TOTAL))
  const picked: LanguageTask[] = []
  if (budget.exam || !fullWeek) {
    const vocab = queue.find((t) => t.task === 'vocab')
    const writing = queue.find((t) => t.task === 'writing')
    if (vocab) picked.push({ ...vocab, minutes: LANGUAGE_MINIMUM.vocab })
    if (writing && (fullWeek || target >= LANGUAGE_MINIMUM_TOTAL)) picked.push({ ...writing, minutes: LANGUAGE_MINIMUM.writing, detail: `Versión corta${budget.exam ? ' (semana de exámenes)' : ''}. ${writing.detail}` })
    else {
      const first = queue[0] ?? maintenance[0]
      if (first && !picked.length) picked.push(first)
    }
  } else {
    let used = 0
    for (const t of maintenance) {
      if (used + t.minutes > target) break
      picked.push(t)
      used += t.minutes
    }
    for (const t of queue) {
      if (used + t.minutes > target && picked.some((p) => p.task === 'vocab')) break
      picked.push(t)
      used += t.minutes
    }
    // Weekly quota: at least one writing even if the queue had not reached the end of the unit.
    if (!picked.some((p) => p.task === 'writing')) {
      const w = queue.find((t) => t.task === 'writing')
      if (w) picked.push(w)
    }
  }
  const load = new Map(args.load)
  const out: NewRow<'daily_blocks'>[] = []
  // A topic's tasks keep their order: grammar → vocabulary → writing never go backwards in time.
  const floor = new Map<string, string>()
  for (const t of picked) {
    const unitKey = t.lesson.split('-').slice(0, 2).join('-')
    const min = floor.get(unitKey) ?? days[0]
    const day = pickDay(days.filter((d) => d >= (min ?? '')), load, t.minutes, settings.max_daily_minutes) ?? days.at(-1)
    if (!day) continue
    load.set(day, (load.get(day) ?? 0) + t.minutes)
    floor.set(unitKey, day)
    out.push({ date: day, source: 'language', task: t.task, title: t.title, detail: t.detail, minutes: t.minutes, spent_minutes: 0, is_done: false, plan_item_id: null, subject_id: null, language: t.language, lesson: t.lesson, origin: 'auto' })
  }
  return out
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
export function rebalance(all: PlanEntry[], today: string, s: Pick<Settings, 'max_daily_minutes' | 'study_days'>, limit: (e: PlanEntry) => string | null): BlockMove[] {
  // Milestones mark a date: they are never moved.
  const late = all.filter((e) => !e.done && e.date < today && e.item?.kind !== 'milestone')
  if (!late.length) return []
  const load = loadByDay(all.filter((e) => e.date >= today))
  const monday = weekStartKey(today)
  const thisWeek = openDays(monday, today, s.study_days)
  const nextWeek = openDays(addDaysKey(monday, 7), addDaysKey(monday, 7), s.study_days)
  const moves: BlockMove[] = []
  for (const e of [...late].sort((a, b) => a.date.localeCompare(b.date) || (a.source === 'master' ? -1 : 1))) {
    const max = limit(e)
    const allowed = (d: string) => !max || d <= max
    const fit = (days: string[]) => days.filter((d) => allowed(d) && (load.get(d) ?? 0) + e.minutes <= s.max_daily_minutes)
    const here = fit(thisWeek)
    const later = here.length ? [] : fit(nextWeek)
    const pool = here.length ? here : later.length ? later : thisWeek.filter(allowed)
    const to = pickDay(pool, load, e.minutes, Number.POSITIVE_INFINITY)
    if (!to) continue
    load.set(to, (load.get(to) ?? 0) + e.minutes)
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
