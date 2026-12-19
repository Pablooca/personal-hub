/**
 * Rebuilds the Máster study plan from a start date (see src/lib/rebuild.ts).
 *
 * Data, either:
 *   --data=<dir>   JSON files exported read-only with the Supabase CLI (<table>.json), or
 *   .env           VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY and PH_EMAIL + PH_PASSWORD (or SUPABASE_SERVICE_ROLE_KEY).
 * Output: prints the plan (dry run); --sql=<file> writes the SQL transaction to run with
 * `supabase db query --remote -f <file>`; --apply writes through the API (needs the .env login).
 *
 * Options: --start=YYYY-MM-DD (default 2026-12-19) · --holiday-end · --holiday-min=150 · --weekend-min=120 · --course-min=<planner max daily> · --class-min=45 · --all
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { rebuildPlan, weeklyGoals, type CarryTask, type RebuildSubject } from '../src/lib/rebuild.ts'
import { addDaysKey } from '../src/lib/studyPlan.ts'

const DATA = process.argv.find((a) => a.startsWith('--data='))?.split('=')[1]
const SQL = process.argv.find((a) => a.startsWith('--sql='))?.split('=')[1]
const env = Object.fromEntries(
  readFileSync(new URL('../.env', import.meta.url), 'utf8')
    .split('\n')
    .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/))
    .filter((m): m is RegExpMatchArray => m !== null)
    .map((m) => [m[1], m[2]]),
)
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d
const APPLY = process.argv.includes('--apply')
const START = arg('start', '2026-12-19')

const url = env.VITE_SUPABASE_URL.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '')
const service = env.SUPABASE_SERVICE_ROLE_KEY
const db = createClient(url, service || env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } })
if (!DATA && !service) {
  if (!env.PH_EMAIL || !env.PH_PASSWORD) throw new Error('Faltan PH_EMAIL y PH_PASSWORD (o SUPABASE_SERVICE_ROLE_KEY) en .env')
  const { error } = await db.auth.signInWithPassword({ email: env.PH_EMAIL, password: env.PH_PASSWORD })
  if (error) throw new Error(`No se ha podido iniciar sesión: ${error.message}`)
}

async function all<T>(table: string): Promise<T[]> {
  if (DATA) return JSON.parse(readFileSync(`${DATA}/${table}.json`, 'utf8')) as T[]
  const out: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select('*').range(from, from + 999)
    if (error) throw new Error(`${table}: ${error.message}`)
    out.push(...(data as T[]))
    if (!data || data.length < 1000) return out
  }
}

type Any = Record<string, any>
const [plans, items, subjects, topics, tests, assessments, events, settingsRows] = await Promise.all(
  ['study_plans', 'study_plan_items', 'study_subjects', 'study_topics', 'study_tests', 'study_assessments', 'events', 'planner_settings'].map((t) => all<Any>(t)),
)
const today = new Date().toISOString().slice(0, 10)
const plan = plans.find((p) => p.start_date <= today && today <= p.end_date) ?? plans.filter((p) => p.start_date > today).sort((a, b) => a.start_date.localeCompare(b.start_date))[0] ?? plans.at(-1)
if (!plan) throw new Error('No hay ningún plan de estudio')

const local = (iso: string) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
const classDays = new Set(events.filter((e) => e.category === 'master' && !e.all_day).map((e) => local(e.start_at)))
const last = plan.exam_date && plan.exam_date <= plan.end_date ? addDaysKey(plan.exam_date, -1) : plan.end_date
const settings = settingsRows[0] ?? {}
const studyDays: number[] = Array.isArray(settings.study_days) && settings.study_days.length ? settings.study_days : [0, 1, 2, 3, 4, 5, 6]
const firstClass = [...classDays].sort().find((d) => d > START)
const HOLIDAY_END = arg('holiday-end', firstClass ? addDaysKey(firstClass, -1) : '2027-01-06')
const HOLIDAY_MIN = Number(arg('holiday-min', '150'))
const WEEKEND_MIN = Number(arg('weekend-min', '120'))
const COURSE_MIN = Number(arg('course-min', String(settings.max_daily_minutes || 90)))
const CLASS_MIN = Number(arg('class-min', '45'))

const daysOff = new Map<string, string>()
for (const [d, l] of [['2026-12-24', 'Nochebuena'], ['2026-12-25', 'Navidad'], ['2026-12-31', 'Nochevieja'], ['2027-01-01', 'Año Nuevo'], ['2027-01-06', 'Reyes'], ['2027-01-29', 'Regional de Birmingham'], ['2027-01-30', 'Regional de Birmingham'], ['2027-01-31', 'Regional de Birmingham']])
  if (d >= START && d <= last) daysOff.set(d, l)
const weekday = (k: string) => (new Date(`${k}T12:00:00Z`).getUTCDay() + 6) % 7
const dayMinutes = (d: string) => (daysOff.has(d) || !studyDays.includes(weekday(d)) ? 0 : d <= HOLIDAY_END ? HOLIDAY_MIN : classDays.has(d) ? CLASS_MIN : weekday(d) >= 5 ? WEEKEND_MIN : COURSE_MIN)

// Topic tests: only these levels (the others stay in Tests as optional). Mocks: only these numbers.
const LEVELS = new Set(arg('test-levels', '2,4').split(',').map(Number))
const MOCKS = new Set(arg('mocks', '1,3,5,7,9,11,13,14,15').split(',').map(Number))
const keepTest = (x: Any) =>
  x.kind === 'topic' ? x.level === null || LEVELS.has(x.level) : x.kind === 'mock' ? !/Simulacro (\d+)/.test(x.name) || MOCKS.has(Number(x.name.match(/Simulacro (\d+)/)[1])) : true
const planItems = items.filter((i) => i.plan_id === plan.id)
// What is already done counts even when the topic was not ticked in Temas.
const doneItems = planItems.filter((i) => i.is_done)
const doneTests = new Set(doneItems.map((i) => i.test_id).filter(Boolean))
for (const t of topics) {
  const mine = doneItems.filter((i) => i.topic_id === t.id || (i.subject_id === t.subject_id && i.title && i.title.includes(String(t.name).split(' · ').slice(0, 2).join('·'))))
  if (mine.some((i) => /subrayado/i.test(i.title))) t.highlighted = true
  const vuelta = mine.filter((i) => /1ª vuelta/i.test(i.title)).map((i) => i.date).sort().at(-1)
  if (vuelta && !t.studied) (t.studied = true), (t.last_studied = vuelta)
}
const inPlan = new Set(planItems.map((i) => i.subject_id).filter(Boolean))
const MOVABLE = new Set(['study', 'test', 'review', 'mock'])
// Only the subjects whose notes are marked as printed («Apuntes en papel»): the others wait.
const onPaper = (s: Any) => s.on_paper === true
const input: RebuildSubject[] = subjects
  .filter((s) => s.program_id === plan.program_id && onPaper(s) && (inPlan.has(s.id) || (s.status === 'in_progress' && topics.some((t) => t.subject_id === s.id))))
  .map((s) => {
    const own = topics.filter((t) => t.subject_id === s.id).sort((a, b) => a.position - b.position)
    const exams = assessments.filter((a) => a.subject_id === s.id && a.kind === 'exam' && a.due_at && !a.is_done).map((a) => local(a.due_at)).filter((d) => d > START).sort()
    const carry: CarryTask[] = planItems
      .filter((i) => i.subject_id === s.id && !i.is_done && MOVABLE.has(i.kind) && !own.length)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((i) => ({ date: i.date, kind: i.kind, title: i.title.replace(/\s*\(atrasada\)/, ''), notes: String(i.notes ?? '').replace(/\n?Reajustada desde el [^.]+\./, '').trim(), topic_id: i.topic_id, test_id: i.test_id }))
    return { id: s.id, label: s.code || s.name, exam: exams[0] ?? plan.exam_date, topics: own, tests: tests.filter((x) => x.subject_id === s.id && !doneTests.has(x.id) && x.score === null && keepTest(x)).sort((a, b) => a.position - b.position), carry }
  })

const r = rebuildPlan({ planId: plan.id, start: START, last, subjects: input, dayMinutes, daysOff, finalDays: Number(arg('final-days', '14')), reviews: Number(arg('reviews', '1')), mockGap: Number(arg('mock-gap', '5')) })
const goals = weeklyGoals(plan.id, r.rows, START, last, new Map(input.map((s) => [s.id, s.label])))
// Pending tasks of subjects left out (not on paper) are kept as they are.
const rebuilt = new Set(input.map((s) => s.id))
const pending = planItems.filter((i) => !i.is_done && (i.subject_id === null || rebuilt.has(i.subject_id)))

console.log(`Plan «${plan.name}»: ${START} → ${last} (examen ${plan.exam_date ?? '—'}) · vacaciones hasta ${HOLIDAY_END}`)
console.log(`Minutos/día: vacaciones ${HOLIDAY_MIN}, entre semana sin clase ${COURSE_MIN}, fin de semana ${WEEKEND_MIN}, con clase ${CLASS_MIN} · días de estudio ${studyDays.join(',')}`)
for (const s of input) console.log(`  ${s.label}: ${s.topics.length} temas (${s.topics.filter((t) => !t.studied).length} sin estudiar), ${s.tests.length} tests, examen ${s.exam ?? '—'}, ${s.carry.length} tareas sin temario/a mano`)
console.log(`Se borran ${pending.length} tareas sin hacer (${planItems.length - pending.length} hechas se quedan). Nuevas: ${r.rows.length} + ${goals.length} objetivos semanales · ${Math.round(r.minutes / 60)} h · no caben: ${r.overflow}`)
let capMin = 0
for (let d = START; d <= last; d = addDaysKey(d, 1)) capMin += dayMinutes(d)
console.log(`Capacidad: ${Math.round(capMin / 60)} h en total`)
console.log('Fases:', r.phases.map((p) => `${p.name} ${p.start}→${p.end}`).join(' | '))
const byDay = new Map<string, string[]>()
for (const x of r.rows) byDay.set(x.date, [...(byDay.get(x.date) ?? []), `${x.kind}: ${x.title}`])
for (const [d, l] of byDay) if (process.argv.includes('--all') || d <= addDaysKey(START, 20)) console.log(` ${d}  ${l.join('  ·  ')}`)

if (SQL) {
  const q = (v: unknown) => (v === null || v === undefined ? 'null' : typeof v === 'boolean' || typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
  const cols = ['user_id', 'plan_id', 'subject_id', 'topic_id', 'test_id', 'kind', 'date', 'end_date', 'title', 'notes', 'is_done', 'origin'] as const
  const rows = [...goals, ...r.rows].map((x) => ({ ...x, user_id: plan.user_id }) as Record<string, unknown>)
  const lines = ['begin;']
  if (pending.length) lines.push(`delete from public.study_plan_items where plan_id = ${q(plan.id)} and not is_done and id in (${pending.map((x) => q(x.id)).join(', ')});`)
  for (let i = 0; i < rows.length; i += 200)
    lines.push(`insert into public.study_plan_items (${cols.join(', ')}) values\n${rows.slice(i, i + 200).map((x) => `(${cols.map((c) => (c === 'date' || c === 'end_date') && x[c] ? `${q(x[c])}::date` : q(x[c])).join(', ')})`).join(',\n')};`)
  lines.push(`update public.study_plans set start_date = ${q(START < plan.start_date || plan.start_date <= today ? START : plan.start_date)}::date, phases = ${q(JSON.stringify(r.phases))}::jsonb where id = ${q(plan.id)};`)
  lines.push('commit;')
  writeFileSync(SQL, lines.join('\n') + '\n')
  console.log(`SQL escrito en ${SQL}`)
}

if (APPLY) {
  const userId = plan.user_id
  const rows = [...goals, ...r.rows].map((x) => ({ ...x, user_id: userId }))
  for (let i = 0; i < pending.length; i += 200) {
    const { error } = await db.from('study_plan_items').delete().in('id', pending.slice(i, i + 200).map((x) => x.id))
    if (error) throw new Error(`borrar: ${error.message}`)
  }
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from('study_plan_items').insert(rows.slice(i, i + 500))
    if (error) throw new Error(`insertar: ${error.message}`)
  }
  const { error } = await db.from('study_plans').update({ start_date: START < plan.start_date || plan.start_date <= today ? START : plan.start_date, phases: r.phases }).eq('id', plan.id)
  if (error) throw new Error(`plan: ${error.message}`)
  console.log('✔ Plan rehecho en Supabase')
}
