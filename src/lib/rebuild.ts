/**
 * Rebuild a whole study plan from a start date, with the real syllabus:
 *  - every topic not yet studied gets underlining and a first pass (split by pages),
 *    its tests the day after and spaced reviews (1 week, then 2 more);
 *  - topics already studied keep their spaced reviews;
 *  - the last week before each exam is for global tests, mocks and a final pass;
 *  - days off (Christmas Eve, New Year, a tournament…) get nothing.
 * Day by day, what is due goes first; new topics come from the subject with
 * least slack before its exam, so subjects are interleaved by urgency.
 * Pure: dates are YYYY-MM-DD strings.
 */
import { MASTER_MINUTES } from './dailyPlan.ts'
import { passStep } from './planner.ts'
import { addDaysKey, daysBetween, nextReview } from './studyPlan.ts'
import type { NewRow, PlanItemKind, StudyPlanPhase, StudyTopic } from './types.ts'

type Row = NewRow<'study_plan_items'>

export interface RebuildTopic extends Pick<StudyTopic, 'id' | 'name' | 'pages' | 'highlighted' | 'studied' | 'reviews' | 'last_studied' | 'final_pass'> {}
export interface RebuildTest {
  id: string
  name: string
  topic_id: string | null
  kind: 'topic' | 'global' | 'mock'
  level: number | null
}
/** A pending task kept as it is (subjects without syllabus, tasks added by hand). */
export interface CarryTask {
  /** Original day: kept when it is still ahead (tied to a class), otherwise moved to the start. */
  date: string
  kind: PlanItemKind
  title: string
  notes: string
  topic_id: string | null
  test_id: string | null
}
export interface RebuildSubject {
  id: string
  label: string
  /** Exam day; null = the end of the plan. */
  exam: string | null
  topics: RebuildTopic[]
  tests: RebuildTest[]
  carry: CarryTask[]
}
export interface RebuildInput {
  planId: string
  start: string
  /** Last day tasks can go to. */
  last: string
  subjects: RebuildSubject[]
  /** Minutes available on a day (0 = day off). */
  dayMinutes: (day: string) => number
  /** Days off with a reason, shown as rest days. */
  daysOff: Map<string, string>
  /** Days reserved before each exam for global tests, mocks and the final pass. */
  finalDays?: number
  /** Spaced reviews per topic after the first pass (1–3). */
  reviews?: number
  /** Days between mocks of a subject, counting back from its exam. */
  mockGap?: number
  /**
   * Most first-pass and underlining sessions a day takes, across all subjects. Default: 2 and 3 on
   * long days (2 h or more), 1 and 2 otherwise. The rest of the day goes to tests and reviews.
   */
  limits?: (day: string) => { vuelta: number; sub: number; later: number }
}
export interface RebuildResult {
  rows: Row[]
  phases: StudyPlanPhase[]
  /** Tasks that did not fit before their deadline (placed on the last possible day). */
  overflow: number
  minutes: number
}

interface Task {
  subject: string
  kind: PlanItemKind
  title: string
  notes: string
  topic_id: string | null
  test_id: string | null
  earliest: string
  deadline: string
  /** New-topic work (counts towards a subject's slack); otherwise it is due work. */
  fresh: boolean
  order: number
  /** Position in the syllabus: a topic is finished before the next one starts. */
  seq?: number
  /** Tied to its day (a class, a holiday plan): goes first on that day. */
  anchor?: boolean
  /** Called when placed: may queue follow-ups. */
  then?: (day: string) => void
}

const minutesOf = (k: PlanItemKind) => MASTER_MINUTES[k] || 0
const parts = (n: number) => (n > 1 ? Array.from({ length: n }, (_, i) => ` (parte ${i + 1}/${n})`) : [''])

export function rebuildPlan(input: RebuildInput): RebuildResult {
  const { start, last } = input
  const finalDays = input.finalDays ?? 7
  const tasks: Task[] = []
  let order = 0
  const deadlineOf = (s: RebuildSubject) => {
    const d = s.exam ? addDaysKey(s.exam, -1) : last
    return d < last ? d : last
  }
  const windowOf = (s: RebuildSubject) => {
    const d = deadlineOf(s)
    const w = addDaysKey(d, -(finalDays - 1))
    return w > start ? w : start
  }
  const push = (t: Omit<Task, 'order'>) => tasks.push({ ...t, order: order++ })

  for (const s of input.subjects) {
    const deadline = deadlineOf(s)
    const window = windowOf(s)
    // Reviews only make sense before the final phase, which re-reads everything anyway.
    const review = (topic: RebuildTopic, from: string, n: number) => {
      const gaps = [7, 14, 30].slice(0, input.reviews ?? 1)
      let day = from
      for (let k = n; k < gaps.length; k++) {
        day = addDaysKey(day, gaps[k])
        if (day >= window) break
        push({ subject: s.id, kind: 'review', title: `Repaso espaciado: ${s.label} ${topic.name}`, notes: 'Sin mirar: explica el tema y repasa lo marcado en rosa.', topic_id: topic.id, test_id: null, earliest: day, deadline: window, fresh: false })
      }
    }
    const topicTests = (topic: RebuildTopic) => s.tests.filter((x) => x.kind === 'topic' && x.topic_id === topic.id)
    for (const [seq, topic] of s.topics.entries()) {
      const pages = topic.pages ?? 8
      if (topic.studied) {
        const next = nextReview(topic)
        if (next && topic.reviews < (input.reviews ?? 1)) {
          const from = next < start ? start : next
          if (from < window) {
            push({ subject: s.id, kind: 'review', title: `Repaso espaciado: ${s.label} ${topic.name}`, notes: 'Sin mirar: explica el tema y repasa lo marcado en rosa.', topic_id: topic.id, test_id: null, earliest: from, deadline: window, fresh: false })
          }
        }
        continue
      }
      // A chain: underlining parts → first-pass parts → tests (+1 day) and reviews.
      const chain: Omit<Task, 'order' | 'earliest'>[] = []
      if (!topic.highlighted)
        for (const p of parts(Math.max(1, Math.ceil(pages / 25))))
          chain.push({ subject: s.id, kind: 'study', title: `${s.label} ${topic.name} · subrayado${p}`, notes: 'Subrayado con los 4 colores (naranja, verde, azul y rosa).', topic_id: topic.id, test_id: null, deadline: window, fresh: true })
      const vueltas = parts(Math.max(1, Math.ceil(pages / 15)))
      vueltas.forEach((p, i) =>
        chain.push({
          subject: s.id, kind: 'study', title: `${s.label} ${topic.name} · 1ª vuelta${p}`, notes: 'Estudio activo: explica el tema sin mirar y marca «1ª vuelta» en Temas.', topic_id: topic.id, test_id: null, deadline: window, fresh: true,
          then:
            i === vueltas.length - 1
              ? (day) => {
                  const list = topicTests(topic)
                  const next = addDaysKey(day, 1)
                  if (!list.length) push({ subject: s.id, kind: 'test', title: `${s.label} ${topic.name} · autotest (10 preguntas propias)`, notes: '', topic_id: topic.id, test_id: null, earliest: next, deadline: window, fresh: false })
                  for (const x of list) {
                    const gap = (x.level ?? 1) >= 4 ? 28 : (x.level ?? 1) === 3 ? 14 : 1
                    const want = addDaysKey(day, gap)
                    const cap = addDaysKey(window, -1)
                    push({ subject: s.id, kind: 'test', title: `Test ${x.name}`, notes: '', topic_id: topic.id, test_id: x.id, earliest: want < cap || cap < next ? want : cap, deadline: window, fresh: false })
                  }
                  review(topic, day, 0)
                }
              : undefined,
        }),
      )
      // Each link becomes available the day after the previous one is placed.
      const link = (k: number, earliest: string) => {
        const c = chain[k]
        const then = c.then
        push({ ...c, seq, earliest, then: (day) => (then?.(day), k + 1 < chain.length && link(k + 1, addDaysKey(day, 1))) })
      }
      link(0, start)
    }
    for (const c of s.carry) {
      const { date, ...rest } = c
      const earliest = date > start ? date : start
      // Still ahead: tied to a class, so it keeps its day. Already late: just more work to fit in.
      const anchor = date >= start
      push({ subject: s.id, ...rest, earliest, deadline: earliest > window ? deadline : window, fresh: !anchor, anchor })
    }
    // Final phase.
    const finals: Omit<Task, 'order'>[] = []
    for (const x of s.tests.filter((t) => t.kind === 'global')) finals.push({ subject: s.id, kind: 'test', title: `Test global ${x.name}`, notes: '', topic_id: null, test_id: x.id, earliest: window, deadline, fresh: false })
    const mocks = s.tests.filter((t) => t.kind === 'mock')
    // Mocks: one every few days, the last ones inside the final week.
    if (mocks.length)
      mocks.forEach((x, k) => {
        const back = addDaysKey(deadline, -(mocks.length - k) * (input.mockGap ?? 5))
        finals.push({ subject: s.id, kind: 'mock', title: x.name.startsWith(s.label) ? `${x.name} · cronometrado` : `${s.label} · ${x.name} · cronometrado`, notes: '', topic_id: null, test_id: x.id, earliest: back > start ? back : start, deadline, fresh: false })
      })
    else if (s.topics.length) finals.push({ subject: s.id, kind: 'mock', title: `${s.label} · simulacro cronometrado con tests de todos los temas`, notes: '', topic_id: null, test_id: null, earliest: window, deadline, fresh: false })
    const groups = Math.min(3, Math.ceil(s.topics.length / 3))
    for (let g = 0; g < groups; g++) {
      const from = Math.floor((g * s.topics.length) / groups)
      const to = Math.floor(((g + 1) * s.topics.length) / groups) - 1
      const name = (i: number) => {
        const n = s.topics[i].name
        const code = n.match(/^(UA\s*\d+\s*·\s*T\s*\d+|Anexo\s*\S*|Tema\s+\d+)/i)
        return code ? code[1].replace(/\s+/g, '') : n.split(/\s+/).slice(0, 3).join(' ')
      }
      finals.push({ subject: s.id, kind: 'study', title: `${s.label} · vuelta final: ${from === to ? name(from) : `${name(from)} – ${name(to)}`}`, notes: 'Solo lo subrayado en naranja y rosa; marca «Vuelta final» en Temas.', topic_id: null, test_id: null, earliest: window, deadline, fresh: false })
    }
    for (const f of finals) push(f)
  }

  // ---------------------------------------------------------------- placement
  const rows: Row[] = []
  const placed = new Set<Task>()
  const freshLeft = new Map<string, number>()
  for (const t of tasks) if (t.fresh) freshLeft.set(t.subject, (freshLeft.get(t.subject) ?? 0) + minutesOf(t.kind))
  const avg = (() => {
    let sum = 0
    let n = 0
    for (let d = start; d <= last; d = addDaysKey(d, 1)) (sum += input.dayMinutes(d)), n++
    return Math.max(15, sum / Math.max(1, n))
  })()
  const subjectById = new Map(input.subjects.map((s) => [s.id, s]))
  const lastVuelta = new Map<string, string>()
  let overflow = 0
  let minutes = 0
  const add = (t: Task, day: string) => {
    placed.add(t)
    rows.push({ plan_id: input.planId, subject_id: t.subject, topic_id: t.topic_id, test_id: t.test_id, kind: t.kind, date: day, end_date: null, title: t.title.slice(0, 200), notes: t.notes, is_done: false, origin: 'rebuild' })
    minutes += minutesOf(t.kind)
    if (t.fresh) freshLeft.set(t.subject, (freshLeft.get(t.subject) ?? 0) - minutesOf(t.kind))
    if (t.title.includes('1ª vuelta')) lastVuelta.set(t.subject, day > (lastVuelta.get(t.subject) ?? '') ? day : lastVuelta.get(t.subject)!)
    t.then?.(day)
  }
  // Subjects advance in parallel: the one with the largest share of new work left goes first;
  // a subject whose final week is close and still has a lot left jumps the queue.
  const freshTotal = new Map(freshLeft)
  const slack = (subject: string, day: string) => {
    const left = freshLeft.get(subject) ?? 0
    const urgent = daysBetween(day, windowOf(subjectById.get(subject)!)) - left / avg
    return Math.min(urgent, 0) - left / Math.max(1, freshTotal.get(subject) ?? 1)
  }

  for (let day = start; day <= last; day = addDaysKey(day, 1)) {
    let cap = input.dayMinutes(day)
    if (input.daysOff.has(day)) {
      rows.push({ plan_id: input.planId, subject_id: null, topic_id: null, test_id: null, kind: 'rest', date: day, end_date: null, title: `Descanso: ${input.daysOff.get(day)}`, notes: '', is_done: false, origin: 'rebuild' })
      continue
    }
    const usedTopics = new Set<string>()
    // One first pass a day; up to two topics gone over again (reviews, final pass).
    const limit = input.limits?.(day) ?? (input.dayMinutes(day) >= 120 ? { vuelta: 1, sub: 3, later: 2 } : { vuelta: 1, sub: 2, later: 2 })
    const done = { vuelta: 0, sub: 0, later: 0 }
    const stepOf = (t: Task) => passStep(t)
    const allowed = (t: Task) => {
      const step = stepOf(t)
      return !step || done[step] < limit[step]
    }
    let freshToday = 0
    const dayCap = cap
    for (;;) {
      const open = tasks.filter((t) => !placed.has(t) && t.earliest <= day && !(t.topic_id && usedTopics.has(t.topic_id) && t.kind !== 'study') && allowed(t))
      if (!open.length) break
      // Late or due work first (by deadline), then new topics from the most urgent subject.
      const due = open.filter((t) => !t.fresh).sort((a, b) => a.deadline.localeCompare(b.deadline) || a.earliest.localeCompare(b.earliest) || a.order - b.order)
      const fresh = open.filter((t) => t.fresh).sort((a, b) => slack(a.subject, day) - slack(b.subject, day) || (a.seq ?? 1e9) - (b.seq ?? 1e9) || a.order - b.order)
      // About two thirds of each day move the syllabus forward; the rest is tests and reviews.
      // Due work more than a week late always goes first.
      const late = due.filter((t) => t.anchor || daysBetween(t.earliest, day) > 7).sort((a, b) => Number(!!b.anchor) - Number(!!a.anchor) || a.earliest.localeCompare(b.earliest))
      const rest = due.filter((t) => !late.includes(t))
      const queue = freshToday < dayCap * 0.65 ? [...late, ...fresh, ...rest] : [...late, ...rest, ...fresh]
      const pick = queue.find((t) => minutesOf(t.kind) <= cap) ?? (cap === input.dayMinutes(day) && cap >= 30 ? queue[0] : undefined)
      if (!pick) break
      // Overdue: past its deadline already.
      if (day > pick.deadline) overflow++
      cap -= minutesOf(pick.kind)
      if (pick.topic_id) usedTopics.add(pick.topic_id)
      if (pick.fresh) freshToday += minutesOf(pick.kind)
      const step = stepOf(pick)
      if (step) done[step]++
      add(pick, day)
    }
  }
  // Whatever is left goes to the last day so nothing silently disappears.
  for (const t of tasks) if (!placed.has(t)) (overflow++, add(t, t.deadline < last ? t.deadline : last))
  // Tasks that were added after the loop passed their day (follow-ups of the last placements).
  for (const t of tasks) if (!placed.has(t)) (overflow++, add(t, last))

  for (const s of input.subjects) {
    const d = lastVuelta.get(s.id)
    if (d) rows.push({ plan_id: input.planId, subject_id: s.id, topic_id: null, test_id: null, kind: 'milestone', date: d, end_date: null, title: `${s.label}: 1ª vuelta completa`, notes: '', is_done: false, origin: 'rebuild' })
  }

  // ---------------------------------------------------------------- phases
  const firstWindow = input.subjects.map(windowOf).sort()[0] ?? last
  const firstDone = [...lastVuelta.values()].sort().at(-1) ?? start
  const phases: StudyPlanPhase[] = []
  const p1End = firstDone < firstWindow ? firstDone : addDaysKey(firstWindow, -1)
  if (p1End >= start) phases.push({ name: 'Primera vuelta', start, end: p1End, goal: 'Subrayar y estudiar cada tema una vez, con su test al día siguiente.' })
  const p2Start = phases.length ? addDaysKey(p1End, 1) : start
  const p2End = addDaysKey(firstWindow, -1)
  if (p2End >= p2Start) phases.push({ name: 'Repaso y tests', start: p2Start, end: p2End, goal: 'Repasos espaciados y tests de nivel alto; reforzar los temas flojos.' })
  const p3Start = phases.length ? addDaysKey(phases.at(-1)!.end, 1) : start
  if (last >= p3Start) phases.push({ name: 'Simulacros y vuelta final', start: p3Start, end: last, goal: 'Tests globales, simulacros cronometrados y vuelta final antes de cada examen.' })

  rows.sort((a, b) => a.date.localeCompare(b.date))
  return { rows, phases, overflow, minutes }
}

/** Monday-to-Sunday weekly goals from the placed rows: first passes and mocks of each week. */
export function weeklyGoals(planId: string, rows: Row[], start: string, last: string, labels: Map<string, string>): Row[] {
  const out: Row[] = []
  const monday = (d: string) => addDaysKey(d, -((new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7))
  for (let w = monday(start); w <= last; w = addDaysKey(w, 7)) {
    const end = addDaysKey(w, 6)
    const inWeek = rows.filter((r) => r.date >= w && r.date <= end && r.kind !== 'rest')
    const firsts = new Map<string, number>()
    for (const r of inWeek) if (r.title.includes('1ª vuelta') && !/parte (?!1\/)/.test(r.title)) firsts.set(r.subject_id ?? '', (firsts.get(r.subject_id ?? '') ?? 0) + 1)
    const mocks = inWeek.filter((r) => r.kind === 'mock').length
    const bits = [...firsts].map(([s, n]) => `${n} ${n === 1 ? 'tema' : 'temas'} de ${labels.get(s) ?? 'otra'}`)
    if (mocks) bits.push(`${mocks} ${mocks === 1 ? 'simulacro' : 'simulacros'}`)
    if (!bits.length) continue
    out.push({ plan_id: planId, subject_id: null, topic_id: null, test_id: null, kind: 'goal', date: w < start ? start : w, end_date: end > last ? last : end, title: firsts.size ? `1ª vuelta: ${bits.join(', ')}` : `Semana de ${bits.join(', ')}`, notes: '', is_done: false, origin: 'rebuild' })
  }
  return out
}
