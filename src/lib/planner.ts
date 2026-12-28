/**
 * The "smart" part of the study plan, as pure functions:
 *  - replan: move unfinished tasks of past days to the next days, filling
 *    buffer days first, without passing the end of the plan or the exam.
 *  - parseSyllabusIndex: read the topics (and their pages) from the index of a summary PDF.
 *  - scheduleModule: turn a module's topics and class dates into daily tasks.
 */
import { addDaysKey, daysBetween, withSubject } from './studyPlan.ts'
import { METHOD, reviewTitle } from './studyMethod.ts'
import type { Dataset, NewRow, PlanItemKind, StudyPlan, StudyPlanItem } from './types.ts'

/** Effort of each kind of task, in "study sessions". */
export const WEIGHT: Record<PlanItemKind, number> = { goal: 0, study: 1, test: 0.5, review: 0.5, mock: 1.5, buffer: 0, rest: 0, milestone: 0.25 }
const MOVABLE = new Set<PlanItemKind>(['study', 'test', 'review', 'mock'])

const weekday = (k: string) => new Date(`${k}T12:00:00Z`).getUTCDay() // 0 = Sunday

/** Unfinished tasks from days before today that can be moved. */
export const overdue = (items: StudyPlanItem[], today: string) =>
  items.filter((i) => MOVABLE.has(i.kind) && !i.is_done && i.date < today).sort((a, b) => a.date.localeCompare(b.date) || a.created_at.localeCompare(b.created_at))

const pad = (n: number) => String(n).padStart(2, '0')
/** Calendar day of an instant, in local time. */
export const localDay = (iso: string) => {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Class days (evening classes of the master) and public holidays, from the calendar. */
export function dayInfo(d: Pick<Dataset, 'events'>): DayInfo {
  const classDays = new Set<string>()
  const holidays = new Set<string>()
  for (const e of d.events) {
    if (e.category === 'master' && !e.all_day) classDays.add(localDay(e.start_at))
    if (e.category === 'holiday') holidays.add(localDay(e.start_at))
  }
  return { classDays, holidays }
}

/** Last day tasks can go to: the end of the plan, and never the exam day or after. */
export const lastDay = (plan: Pick<StudyPlan, 'exam_date' | 'end_date'>) => (plan.exam_date && plan.exam_date <= plan.end_date ? addDaysKey(plan.exam_date, -1) : plan.end_date)

export interface DayInfo {
  /** Days with a class in the evening: little room. */
  classDays: ReadonlySet<string>
  /** Public holidays: as much room as a weekend. */
  holidays?: ReadonlySet<string>
}

/** How much fits in a day, in study sessions. */
export function capacity(day: string, dayItems: StudyPlanItem[], info: DayInfo): number {
  const wd = weekday(day)
  let cap = info.classDays.has(day) ? 1.5 : wd === 0 || wd === 6 || info.holidays?.has(day) ? 4.5 : 2.5
  if (dayItems.some((i) => i.kind === 'buffer')) cap += 2
  const rest = dayItems.filter((i) => i.kind === 'rest')
  const fullRest = rest.length > 0 && dayItems.every((i) => i.kind === 'rest' || i.kind === 'goal')
  if (fullRest) cap = 0.5
  else if (rest.length) cap -= 1
  return cap
}

export interface Move {
  id: string
  title: string
  from: string
  to: string
}

/**
 * Where to put each overdue task: a buffer day if there is one soon with room,
 * otherwise the day with most room, preferring the nearest. A topic's tasks keep
 * their order (the first pass never lands after its test).
 */
export function replan(items: StudyPlanItem[], today: string, last: string, info: DayInfo): Move[] {
  if (!overdue(items, today).length || last < today) return []
  // First passes: one a day, the missed ones pushing the rest (with their tests and reviews).
  const cascade = cascadeFirstPasses(items, today, last, info)
  const moved = new Map(cascade.moves.map((m) => [m.id, m.to]))
  const now = items.map((i) => (moved.has(i.id) ? { ...i, date: moved.get(i.id)! } : i))
  const late = overdue(now, today)
  const load = new Map<string, number>()
  const byDay = new Map<string, StudyPlanItem[]>()
  for (const i of now) {
    if (i.kind === 'goal' || i.date < today) continue
    byDay.set(i.date, [...(byDay.get(i.date) ?? []), i])
    if (!i.is_done) load.set(i.date, (load.get(i.date) ?? 0) + WEIGHT[i.kind])
  }
  const days: string[] = []
  for (let d = today; d <= last; d = addDaysKey(d, 1)) days.push(d)
  const caps = new Map(days.map((d) => [d, capacity(d, byDay.get(d) ?? [], info)]))
  const isBuffer = (d: string) => (byDay.get(d) ?? []).some((i) => i.kind === 'buffer')
  const floor = new Map(cascade.floor) // topic → earliest day for its next task
  // First passes, underlinings and later passes per day stay under the daily limits here too.
  const counts = { vuelta: new Map<string, number>(), sub: new Map<string, number>(), later: new Map<string, number>() }
  for (const i of now) {
    const step = passStep(i)
    if (step && i.date >= today && (!i.is_done || step === 'vuelta')) counts[step].set(i.date, (counts[step].get(i.date) ?? 0) + 1)
  }

  const moves: Move[] = [...cascade.moves]
  for (const i of late) {
    const w = WEIGHT[i.kind]
    const step = passStep(i)
    const min = (i.topic_id && floor.get(i.topic_id)) || today
    const score = (d: string) => {
      const ratio = ((load.get(d) ?? 0) + w) / Math.max(0.5, caps.get(d)!)
      return ratio + daysBetween(today, d) * 0.03 - (isBuffer(d) ? 0.6 : 0)
    }
    // Never on the same day as a first pass that was lined up again.
    const pass = i.topic_id ? cascade.floor.get(i.topic_id) : undefined
    const candidates = days.filter((d) => d >= min && (!pass || d > pass))
    if (!candidates.length) continue
    const underLimit = (d: string) => !step || (counts[step].get(d) ?? 0) < dailyLimits(d, info)[step]
    const fits = candidates.filter((d) => (load.get(d) ?? 0) + w <= caps.get(d)! + 1e-9 && underLimit(d))
    const limited = candidates.filter(underLimit)
    const pool = fits.length ? fits : limited.length ? limited : candidates
    const to = pool.reduce((best, d) => (score(d) < score(best) ? d : best))
    load.set(to, (load.get(to) ?? 0) + w)
    if (step) counts[step].set(to, (counts[step].get(to) ?? 0) + 1)
    if (i.topic_id) floor.set(i.topic_id, to)
    moves.push({ id: i.id, title: i.title, from: i.date, to })
  }
  return moves
}

// ------------------------------------------------------------------ syllabus
export interface SyllabusTopic {
  code: string
  name: string
  /** First page in the PDF (as printed in the index). */
  page: number | null
  pages: number | null
}

/**
 * Topics from the "Índice" of a summary: lines like
 * "UA1·T02 — Arquitectura en la Ciencia de Datos 13" or "Tema 3. Redes convolucionales ..... 27".
 * Lines broken by hyphenation are joined.
 */
export function parseSyllabusIndex(text: string, totalPages?: number): SyllabusTopic[] {
  const flat = text
    .replace(/(\p{L})-\s*\n\s*(\p{L})/gu, '$1$2')
    .replace(/\s+/g, ' ')
    .replace(/\.{3,}/g, ' ')
  const start = flat.search(/[ÍI]ndice/i)
  const body = start >= 0 ? flat.slice(start) : flat
  const re = /((?:UA\s*\d+\s*·\s*T\s*\d+)|(?:Anexo\s*·?\s*A?\d+)|(?:Tema\s+\d+)|(?:Unidad\s+\d+)|(?:Cap[ií]tulo\s+\d+))\s*[—–:.-]?\s*(.+?)\s*(\d{1,3})(?=\s*(?:UA\s*\d|Anexo|Tema\s+\d|Unidad\s+\d|Cap[ií]tulo\s+\d|\d{1,3}\s*$|$))/giu
  const out: SyllabusTopic[] = []
  for (const m of body.matchAll(re)) {
    const code = m[1].replace(/\s*·\s*/g, '·').replace(/\s+/g, ' ').trim()
    if (out.some((t) => t.code.toLowerCase() === code.toLowerCase())) continue
    out.push({ code, name: m[2].trim(), page: Number(m[3]), pages: null })
  }
  out.forEach((t, i) => {
    const next = out[i + 1]?.page ?? (totalPages ? totalPages + 1 : null)
    t.pages = t.page !== null && next !== null && next > t.page ? next - t.page : null
  })
  return out
}

// ------------------------------------------------------------------ module scheduling
export interface ModuleInput {
  planId: string
  subjectId: string
  label: string // short subject label for titles ("DL")
  /** `highlighted` / `studied`: that step is already done, so it isn't planned again. */
  topics: { id: string; name: string; pages: number | null; tests: { id: string; name: string; level: number | null }[]; highlighted?: boolean; studied?: boolean }[]
  /** Class dates of the module, YYYY-MM-DD. */
  classes: string[]
  today: string
  /** Last day the plan can use. */
  last: string
  /** Load already planned per day (other subjects). */
  load: Map<string, number>
  /** First passes and underlinings already on each day (other subjects, other tasks): counted against the limits and updated. */
  taken?: { sub: Map<string, number>; vuelta: Map<string, number>; later?: Map<string, number> }
  info: DayInfo
}

type Row = NewRow<'study_plan_items'>

/** A first-pass session (also each part of a long topic), not the final pass. */
export const isFirstPass = (i: Pick<StudyPlanItem, 'kind' | 'title'>) => i.kind === 'study' && i.title.includes('1ª vuelta')
export const isUnderlining = (i: Pick<StudyPlanItem, 'kind' | 'title'>) => i.kind === 'study' && i.title.includes(' · subrayado')
/** Going over a topic again after its first pass: spaced reviews, second or later passes and the final pass. */
export const isLaterPass = (i: Pick<StudyPlanItem, 'kind' | 'title'>) => i.kind === 'review' || (i.kind === 'study' && /vuelta final|[2-9]ª vuelta/i.test(i.title))

/** What counts against which daily limit (null: tests, mocks… not limited). */
export function passStep(i: Pick<StudyPlanItem, 'kind' | 'title'>): 'vuelta' | 'sub' | 'later' | null {
  return isFirstPass(i) ? 'vuelta' : isUnderlining(i) ? 'sub' : isLaterPass(i) ? 'later' : null
}

export type DayLimits = { vuelta: number; sub: number; later: number }

/**
 * Most topics a day takes: 1 first pass always (one topic studied properly is 45–90 min, and none on
 * class days), up to 2 when going over topics again, and a few underlinings.
 */
export function dailyLimits(day: string, info: DayInfo): DayLimits {
  const wd = weekday(day)
  if (info.classDays.has(day)) return { vuelta: 0, sub: 1, later: 1 }
  if (wd === 0 || wd === 6 || info.holidays?.has(day)) return { vuelta: 1, sub: 3, later: 2 }
  return { vuelta: 1, sub: 2, later: 2 }
}

/**
 * Keeps the first passes at one per day when one is left undone: the pending first passes (the late
 * ones first) are lined up again from today, each on its own day or the next free one, so a missed
 * topic pushes the following ones a day instead of piling up. The later tasks of a topic whose first
 * pass moves (its tests and reviews) move with it by the same number of days. Never past `last`.
 * `floor` is the day of each moved topic's first pass: its other late tasks go after it.
 */
export function cascadeFirstPasses(items: StudyPlanItem[], today: string, last: string, info: DayInfo): { moves: Move[]; floor: Map<string, string> } {
  const moves: Move[] = []
  const floor = new Map<string, string>()
  const passes = items.filter((i) => isFirstPass(i) && !i.is_done).sort((a, b) => a.date.localeCompare(b.date) || a.created_at.localeCompare(b.created_at))
  if (last < today || !passes.some((i) => i.date < today)) return { moves, floor }
  const used = new Map<string, number>()
  for (const i of items) if (isFirstPass(i) && i.is_done && i.date >= today) used.set(i.date, (used.get(i.date) ?? 0) + 1)
  const later = new Map<string, number>()
  for (const i of items) if (isLaterPass(i) && !i.is_done && i.date >= today) later.set(i.date, (later.get(i.date) ?? 0) + 1)
  const free = (d: string, kind: 'vuelta' | 'later', counts: Map<string, number>) => (counts.get(d) ?? 0) < dailyLimits(d, info)[kind]
  const first = (from: string, ok: (d: string) => boolean) => {
    for (let d = from; d <= last; d = addDaysKey(d, 1)) if (ok(d)) return d
    return null
  }
  const shifted = new Set<string>()
  let prev = today
  for (const p of passes) {
    const min = [today, p.date, prev, floor.get(p.topic_id ?? '') ?? today].reduce((a, b) => (b > a ? b : a))
    const to = first(min, (d) => free(d, 'vuelta', used)) ?? (min <= last ? min : last)
    used.set(to, (used.get(to) ?? 0) + 1)
    prev = to
    if (p.topic_id) floor.set(p.topic_id, to)
    if (to === p.date) continue
    moves.push({ id: p.id, title: p.title, from: p.date, to })
    if (!p.topic_id || to < p.date) continue
    // Its tests and reviews keep their distance from the first pass.
    for (const d of items) {
      if (d.topic_id !== p.topic_id || d.is_done || isFirstPass(d) || isUnderlining(d) || !MOVABLE.has(d.kind) || d.date < today || d.date <= p.date || shifted.has(d.id)) continue
      const target = addDaysKey(to, Math.max(1, daysBetween(p.date, d.date)))
      if (target <= d.date) continue
      let dest = target > last ? last : target
      if (isLaterPass(d)) {
        later.set(d.date, (later.get(d.date) ?? 1) - 1)
        dest = first(dest, (x) => free(x, 'later', later)) ?? dest
        later.set(dest, (later.get(dest) ?? 0) + 1)
      }
      shifted.add(d.id)
      moves.push({ id: d.id, title: d.title, from: d.date, to: dest })
    }
  }
  return { moves, floor }
}

/**
 * Topics are assumed to be taught in order, spread over the class dates. Each
 * topic gets: underlining within 48 h of its class, a first pass on the next
 * free day, its tests (N1–N2 right after, N3–N4 a week later) and a spaced
 * review a week after the first pass.
 * No day takes more first passes or reviews than `dailyLimits` (nor more load than its
 * capacity): topics whose class is already past are lined up one after another
 * instead of all landing on the next days.
 */
export function scheduleModule(m: ModuleInput): Row[] {
  const out: Row[] = []
  const load = new Map(m.load)
  const count = m.taken ?? { sub: new Map<string, number>(), vuelta: new Map<string, number>() }
  const later = (count.later ??= new Map<string, number>())
  const free = (d: string) => !m.info.classDays.has(d)
  const add = (date: string, kind: PlanItemKind, title: string, extra: Partial<Row> = {}) => {
    out.push({ plan_id: m.planId, subject_id: m.subjectId, topic_id: null, test_id: null, kind, date, end_date: null, title, notes: '', is_done: false, origin: 'module', ...extra })
    load.set(date, (load.get(date) ?? 0) + WEIGHT[kind])
  }
  const room = (d: string, w: number) => (load.get(d) ?? 0) + w <= capacity(d, [], m.info) + 1e-9
  const days = (from: string, ok: (d: string) => boolean = () => true) => {
    const out: string[] = []
    for (let d = from < m.today ? m.today : from; d <= m.last; d = addDaysKey(d, 1)) if (ok(d)) out.push(d)
    return out
  }
  /** Least loaded day among the first `span` allowed days from `from` (reviews and tests). */
  const pick = (from: string, span: number, ok: (d: string) => boolean = () => true) => {
    const opts = days(from, ok).slice(0, span)
    if (!opts.length) return m.last
    return opts.reduce((a, b) => ((load.get(b) ?? 0) < (load.get(a) ?? 0) ? b : a))
  }
  /** First day from `from` under the daily limit of `kind` and with room; if none, the one with fewest of them. */
  const slot = (from: string, kind: 'sub' | 'vuelta', ok: (d: string) => boolean = () => true) => {
    const opts = days(from, ok)
    if (!opts.length) return m.last
    const used = (d: string) => count[kind].get(d) ?? 0
    const day = opts.find((d) => used(d) < dailyLimits(d, m.info)[kind] && room(d, 1)) ?? opts.find((d) => used(d) < dailyLimits(d, m.info)[kind]) ?? opts.reduce((a, b) => (used(b) < used(a) ? b : a))
    count[kind].set(day, used(day) + 1)
    return day
  }
  const classes = [...m.classes].sort()
  const n = m.topics.length
  if (!n) return out
  const totalPages = m.topics.reduce((a, t) => a + (t.pages ?? 8), 0)
  let cumulative = 0
  let lastVuelta = m.today
  // A topic is never underlined or studied before the previous one.
  let prevSub = m.today
  let prevVuelta = m.today
  for (const t of m.topics) {
    // The class where this topic is (roughly) taught, by its position in the syllabus.
    const share = cumulative / totalPages
    cumulative += t.pages ?? 8
    const taught = classes.length ? classes[Math.min(classes.length - 1, Math.floor(share * classes.length))] : m.today
    const base = taught < m.today ? addDaysKey(m.today, -1) : taught
    const pages = t.pages ? ` (${t.pages} págs.)` : ''
    // First pass done: its reviews come from «Toca repasar».
    if (t.studied) continue
    const subFrom = addDaysKey(base, 1)
    const sub = t.highlighted ? (subFrom > prevSub ? subFrom : prevSub) : slot(subFrom > prevSub ? subFrom : prevSub, 'sub')
    prevSub = sub
    if (!t.highlighted) add(sub, 'study', `${m.label} ${t.name} · subrayado${pages}`, { topic_id: t.id, notes: 'Subrayado con los 4 colores (naranja, verde, azul y rosa).' })
    const vueltaFrom = t.highlighted ? sub : addDaysKey(sub, 1)
    const vuelta = slot(vueltaFrom > prevVuelta ? vueltaFrom : prevVuelta, 'vuelta', free)
    prevVuelta = vuelta
    add(vuelta, 'study', `${m.label} ${t.name} · 1ª vuelta`, { topic_id: t.id, notes: METHOD.firstPass })
    lastVuelta = vuelta > lastVuelta ? vuelta : lastVuelta
    const easy = t.tests.filter((x) => (x.level ?? 1) <= 2)
    const hard = t.tests.filter((x) => (x.level ?? 1) > 2)
    const testDay = pick(addDaysKey(vuelta, 1), 2, free)
    if (t.tests.length === 0) add(testDay, 'test', `${m.label} ${t.name} · autotest (10 preguntas propias o tests de la carpeta)`, { topic_id: t.id, notes: METHOD.test })
    for (const x of easy) add(testDay, 'test', withSubject(`Test ${x.name}`, m.label), { topic_id: t.id, test_id: x.id, notes: METHOD.test })
    // A day goes over at most `later` topics again: the review moves on to the next day with room.
    const weekFrom = addDaysKey(vuelta, 7)
    const weekOpts = days(weekFrom).filter((d) => (later.get(d) ?? 0) < dailyLimits(d, m.info).later)
    const week = weekOpts.length && weekOpts[0] > addDaysKey(weekFrom, 2) ? weekOpts[0] : pick(weekFrom, 3, (d) => (later.get(d) ?? 0) < dailyLimits(d, m.info).later)
    later.set(week, (later.get(week) ?? 0) + 1)
    add(week, 'review', reviewTitle(m.label, t.name, ' (1 semana)'), { topic_id: t.id, notes: METHOD.review })
    for (const x of hard) add(week, 'test', withSubject(`Test ${x.name}`, m.label), { topic_id: t.id, test_id: x.id, notes: METHOD.test })
  }
  if (out.length) add(lastVuelta, 'milestone', `${m.label}: 1ª vuelta completa del módulo`)
  return out
}

/** Split topics into `parts` consecutive groups of similar page count (for intensive-review days). */
export function splitByPages<T extends { pages: number | null }>(topics: T[], parts: number): T[][] {
  if (parts <= 0) return []
  const total = topics.reduce((a, t) => a + (t.pages ?? 8), 0)
  const groups: T[][] = Array.from({ length: parts }, () => [])
  let acc = 0
  for (const t of topics) {
    const g = Math.min(parts - 1, Math.floor((acc / total) * parts))
    groups[g].push(t)
    acc += t.pages ?? 8
  }
  return groups.filter((g) => g.length)
}
