/**
 * Salud: weight, sleep and steps. Pure functions (dates are YYYY-MM-DD strings,
 * times HH:MM) so they can be unit-tested.
 *
 * Reference ranges used (healthy adults):
 *  - BMI (WHO): < 18.5 underweight · 18.5–24.9 normal · 25–29.9 overweight · ≥ 30 obesity.
 *  - Sleep (AASM / National Sleep Foundation): 7–9 h; efficiency ≥ 85 %;
 *    deep ≈ 13–23 % and REM ≈ 20–25 % of the night; breathing 12–20 rpm.
 *  - Resting heart rate and breathing are compared with your own baseline
 *    (median of the previous 30 nights): a rise of ≥ 5 ppm or ≥ 1 rpm usually
 *    means fatigue, stress, alcohol, a late dinner or an illness starting.
 */
import { addDaysKey } from './studyPlan.ts'
import type { HealthProfile, SleepLog, StepLog, WeightLog } from './types.ts'

export type Level = 'good' | 'fair' | 'poor' | 'info'
export interface Finding {
  level: Level
  title: string
  text: string
}

export const DEFAULT_PROFILE: Omit<HealthProfile, 'id' | 'user_id' | 'created_at'> = { height_cm: null, target_weight: null, step_goal: 8000, sleep_goal_minutes: 480 }
export function profileOf(rows: HealthProfile[]): Omit<HealthProfile, 'id' | 'user_id' | 'created_at'> & { id: string | null } {
  const r = rows[0]
  return r ? { id: r.id, height_cm: r.height_cm, target_weight: r.target_weight, step_goal: r.step_goal || 8000, sleep_goal_minutes: r.sleep_goal_minutes || 480 } : { ...DEFAULT_PROFILE, id: null }
}

// ------------------------------------------------------------------ helpers
export const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d
const median = (xs: number[]) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

/** "HH:MM" → minutes after midnight (null if empty or invalid). */
export function clock(t: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim())
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  return h < 24 && min < 60 ? h * 60 + min : null
}
export const fmtClock = (m: number) => {
  const x = ((Math.round(m) % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
/** 450 → "7 h 30 min" */
export function fmtHm(m: number | null): string {
  if (m === null || !Number.isFinite(m)) return '—'
  const r = Math.round(m)
  const h = Math.floor(Math.abs(r) / 60)
  const min = Math.abs(r) % 60
  const sign = r < 0 ? '−' : ''
  return h ? `${sign}${h} h${min ? ` ${min} min` : ''}` : `${sign}${min} min`
}
export const fmtKg = (n: number, d = 1) => n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d })
export const fmtSigned = (n: number, d = 1) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${fmtKg(Math.abs(n), d)}`
/** "72,4" / "72.4" → 72.4 */
export const parseNum = (s: string) => {
  const n = Number(s.replace(',', '.').trim())
  return s.trim() && Number.isFinite(n) ? n : null
}

// ------------------------------------------------------------------ weight
export function bmi(kg: number, heightCm: number | null): number | null {
  if (!heightCm) return null
  const m = heightCm / 100
  return kg / (m * m)
}
export function bmiCategory(b: number): { label: string; level: Level } {
  if (b < 18.5) return { label: 'Bajo peso', level: 'fair' }
  if (b < 25) return { label: 'Peso normal', level: 'good' }
  if (b < 30) return { label: 'Sobrepeso', level: 'fair' }
  return { label: 'Obesidad', level: 'poor' }
}
/** Weights with a normal BMI (18.5–24.9) for a height. */
export const healthyRange = (heightCm: number) => {
  const m2 = (heightCm / 100) ** 2
  return [18.5 * m2, 24.9 * m2] as const
}

export interface WeightRow {
  log: WeightLog
  /** Change against the previous weigh-in (null for the first one). */
  delta: number | null
  bmi: number | null
}
const wKey = (w: WeightLog) => `${w.date} ${w.time || '00:00'} ${w.created_at}`

/** Oldest first, each with its change against the previous one and its BMI. */
export function weightRows(logs: WeightLog[], heightCm: number | null): WeightRow[] {
  const sorted = [...logs].sort((a, b) => wKey(a).localeCompare(wKey(b)))
  return sorted.map((log, i) => ({ log, delta: i ? log.weight_kg - sorted[i - 1].weight_kg : null, bmi: bmi(log.weight_kg, heightCm) }))
}

/** Average of each day (several weigh-ins in a day count once), oldest first. */
export function dailyWeights(logs: WeightLog[]): { date: string; kg: number }[] {
  const by = new Map<string, number[]>()
  for (const l of logs) by.set(l.date, [...(by.get(l.date) ?? []), l.weight_kg])
  return [...by.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, xs]) => ({ date, kg: mean(xs)! }))
}

/** Least-squares slope in kg per week over the days given. */
function slopePerWeek(days: { date: string; kg: number }[]): number | null {
  if (days.length < 3) return null
  const t0 = Date.parse(days[0].date)
  const xs = days.map((d) => (Date.parse(d.date) - t0) / 86_400_000)
  if (xs[xs.length - 1] - xs[0] < 6) return null
  const mx = mean(xs)!
  const my = mean(days.map((d) => d.kg))!
  let num = 0
  let den = 0
  xs.forEach((x, i) => {
    num += (x - mx) * (days[i].kg - my)
    den += (x - mx) ** 2
  })
  return den ? (num / den) * 7 : null
}

export interface WeightSummary {
  last: WeightRow | null
  /** Change against the closest weigh-in 7 / 30 days before the last one. */
  change7: number | null
  change30: number | null
  /** Trend of the last 4 weeks, kg per week (regression: one-off swings matter less). */
  trend: number | null
  avg7: number | null
  min: number | null
  max: number | null
  findings: Finding[]
}

export function weightSummary(logs: WeightLog[], profile: Pick<HealthProfile, 'height_cm' | 'target_weight'>): WeightSummary {
  const rows = weightRows(logs, profile.height_cm)
  const last = rows.at(-1) ?? null
  const empty: WeightSummary = { last, change7: null, change30: null, trend: null, avg7: null, min: null, max: null, findings: [] }
  if (!last) return empty
  const days = dailyWeights(logs)
  const lastDay = last.log.date
  const before = (n: number) => {
    const limit = addDaysKey(lastDay, -n)
    const d = [...days].reverse().find((x) => x.date <= limit && x.date >= addDaysKey(limit, -Math.max(3, Math.round(n / 3))))
    return d ? last.log.weight_kg - d.kg : null
  }
  const recent = days.filter((d) => d.date > addDaysKey(lastDay, -28))
  const week = days.filter((d) => d.date > addDaysKey(lastDay, -7))
  const trend = slopePerWeek(recent)
  const kgs = logs.map((l) => l.weight_kg)
  const s: WeightSummary = { last, change7: before(7), change30: before(30), trend, avg7: mean(week.map((d) => d.kg)), min: Math.min(...kgs), max: Math.max(...kgs), findings: [] }

  // What it means.
  const f = s.findings
  if (last.bmi !== null && profile.height_cm) {
    const c = bmiCategory(last.bmi)
    const [lo, hi] = healthyRange(profile.height_cm)
    f.push({ level: c.level, title: `IMC ${fmtKg(last.bmi)} · ${c.label}`, text: `Para ${fmtKg(profile.height_cm, 0)} cm, el rango de peso normal es ${fmtKg(lo)}–${fmtKg(hi)} kg. El IMC no distingue músculo de grasa: si entrenas fuerza, tómalo como orientación.` })
  } else f.push({ level: 'info', title: 'Falta tu altura', text: 'Añádela en «Perfil» para calcular el IMC y tu rango de peso saludable.' })
  if (trend !== null) {
    const pct = (Math.abs(trend) / last.log.weight_kg) * 100
    const dir = Math.abs(trend) < 0.1 ? 'estable' : trend < 0 ? 'bajando' : 'subiendo'
    const level: Level = pct > 1 ? 'poor' : 'good'
    f.push({
      level: dir === 'estable' ? 'good' : level,
      title: `Tendencia: ${dir}${dir === 'estable' ? '' : ` ${fmtKg(Math.abs(trend), 2)} kg/semana`}`,
      text:
        dir === 'estable'
          ? 'En las últimas 4 semanas tu peso se mantiene (variación < 0,1 kg/semana).'
          : pct > 1
            ? `Es un ${fmtKg(pct)} % de tu peso por semana: más rápido de lo recomendable (≈ 0,5–1 %). Si no es intencionado, revisa alimentación y descanso.`
            : `Es un ${fmtKg(pct)} % de tu peso por semana, dentro de un ritmo sostenible (≤ 1 %).`,
    })
  } else f.push({ level: 'info', title: 'Tendencia', text: 'Con al menos 3 pesajes repartidos en una semana se calcula la tendencia real (sin el ruido del día a día).' })
  if (profile.target_weight) {
    const left = last.log.weight_kg - profile.target_weight
    const eta = trend && Math.sign(trend) === -Math.sign(left) && Math.abs(trend) >= 0.05 ? Math.ceil(Math.abs(left / trend)) : null
    f.push({
      level: Math.abs(left) < 0.5 ? 'good' : 'info',
      title: Math.abs(left) < 0.5 ? 'Objetivo alcanzado' : `Faltan ${fmtKg(Math.abs(left))} kg para tu objetivo (${fmtKg(profile.target_weight)} kg)`,
      text: Math.abs(left) < 0.5 ? 'Estás a menos de medio kilo de tu peso objetivo.' : eta ? `Al ritmo actual, unas ${eta} semanas.` : 'Al ritmo actual no te estás acercando al objetivo.',
    })
  }
  const same = rows.filter((r) => r.log.time).map((r) => clock(r.log.time)!)
  if (same.length >= 4 && Math.max(...same) - Math.min(...same) > 180)
    f.push({ level: 'info', title: 'Pésate siempre a la misma hora', text: 'Tus pesajes varían más de 3 h de hora. El peso oscila 1–2 kg a lo largo del día: mejor en ayunas, al levantarte y tras ir al baño.' })
  return s
}

// ------------------------------------------------------------------ sleep
/** Minutes in bed from bedtime to wake-up (crossing midnight). */
export function inBed(s: Pick<SleepLog, 'bedtime' | 'wake_time'>): number | null {
  const b = clock(s.bedtime)
  const w = clock(s.wake_time)
  if (b === null || w === null) return null
  const d = (w - b + 1440) % 1440
  return d || null
}
export const efficiency = (s: SleepLog) => {
  const bed = inBed(s)
  return bed ? Math.min(100, (s.total_minutes / bed) * 100) : null
}
const pct = (part: number | null, total: number) => (part !== null && total > 0 ? (part / total) * 100 : null)
export function stages(s: SleepLog) {
  return { deep: pct(s.deep_minutes, s.total_minutes), light: pct(s.light_minutes, s.total_minutes), rem: pct(s.rem_minutes, s.total_minutes) }
}
/** Bedtime as minutes from 18:00 so 23:30 and 00:30 are one hour apart. */
const bedtimeAxis = (t: string) => {
  const c = clock(t)
  return c === null ? null : (c - 18 * 60 + 1440) % 1440
}

export interface Baseline {
  hr: number | null
  breath: number | null
}
/** Median of the previous 30 nights (needs 5). */
export function baseline(logs: SleepLog[], before: string): Baseline {
  const prev = logs.filter((l) => l.date < before && l.date >= addDaysKey(before, -30))
  const hr = prev.map((l) => l.resting_hr).filter((x): x is number => x !== null)
  const br = prev.map((l) => l.avg_breath).filter((x): x is number => x !== null)
  return { hr: hr.length >= 5 ? median(hr) : null, breath: br.length >= 5 ? median(br) : null }
}

export interface NightReport {
  score: number
  label: string
  level: Level
  findings: Finding[]
}

/** Score 0–100 and what each number of the night means. */
export function nightReport(s: SleepLog, all: SleepLog[], goal: number): NightReport {
  const f: Finding[] = []
  let score = 0
  let max = 0
  const add = (pts: number, of: number) => {
    score += pts
    max += of
  }
  // Duration (40)
  const h = s.total_minutes / 60
  const dur: [Level, number] = h >= 7 && h <= 9 ? ['good', 40] : h > 9 ? ['fair', 30] : h >= 6.5 ? ['fair', 24] : h >= 6 ? ['fair', 14] : h >= 5 ? ['poor', 6] : ['poor', 0]
  add(dur[1], 40)
  const vsGoal = s.total_minutes - goal
  f.push({ level: dur[0], title: `Dormiste ${fmtHm(s.total_minutes)}`, text: `${h >= 7 && h <= 9 ? 'Dentro de lo recomendado para un adulto (7–9 h).' : h > 9 ? 'Más de 9 h: si es habitual, puede indicar sueño de mala calidad o deuda acumulada.' : 'Por debajo de las 7 h recomendadas.'} ${vsGoal >= 0 ? `Cumples tu objetivo (${fmtHm(goal)}).` : `${fmtHm(-vsGoal)} menos que tu objetivo.`}` })
  // Efficiency (20)
  const eff = efficiency(s)
  const bed = inBed(s)
  if (eff !== null && bed) {
    const l: Level = eff >= 85 ? 'good' : eff >= 75 ? 'fair' : 'poor'
    add(l === 'good' ? 20 : l === 'fair' ? 12 : 4, 20)
    f.push({ level: l, title: `Eficiencia ${Math.round(eff)} %`, text: `${fmtHm(bed)} en la cama (${s.bedtime}–${s.wake_time}) y ${fmtHm(s.total_minutes)} dormido. ${l === 'good' ? 'Buena: ≥ 85 %.' : `Lo ideal es ≥ 85 %: estuviste ${fmtHm(bed - s.total_minutes)} despierto en la cama. Evita pantallas en la cama y acuéstate solo cuando tengas sueño.`}` })
  }
  // Stages (15 + 15)
  const st = stages(s)
  if (st.deep !== null) {
    const l: Level = st.deep >= 13 ? 'good' : st.deep >= 10 ? 'fair' : 'poor'
    add(l === 'good' ? 15 : l === 'fair' ? 9 : 3, 15)
    f.push({ level: l, title: `Sueño profundo ${fmtHm(s.deep_minutes)} (${Math.round(st.deep)} %)`, text: `Es el sueño que recupera el cuerpo (músculo, sistema inmune). Lo normal es 13–23 % de la noche. ${l === 'good' ? 'Bien.' : 'Bajo: el alcohol, cenar tarde, el calor en el dormitorio o entrenar intenso muy tarde lo reducen.'}` })
  }
  if (st.rem !== null) {
    const l: Level = st.rem >= 18 ? 'good' : st.rem >= 13 ? 'fair' : 'poor'
    add(l === 'good' ? 15 : l === 'fair' ? 9 : 3, 15)
    f.push({ level: l, title: `REM ${fmtHm(s.rem_minutes)} (${Math.round(st.rem)} %)`, text: `Es el sueño de la memoria y el aprendizaje (clave para estudiar). Lo normal es 20–25 %. ${l === 'good' ? 'Bien.' : 'Bajo: se concentra al final de la noche, así que acortar el sueño o levantarte antes de tiempo es lo que más lo recorta.'}` })
  }
  if (st.light !== null) f.push({ level: 'info', title: `Sueño ligero ${fmtHm(s.light_minutes)} (${Math.round(st.light)} %)`, text: 'Suele ocupar en torno a la mitad de la noche (45–60 %); es normal que sea la fase más larga.' })
  // Heart rate and breathing against your own baseline (10)
  const base = baseline(all, s.date)
  if (s.resting_hr !== null) {
    if (base.hr !== null) {
      const d = s.resting_hr - base.hr
      const l: Level = d >= 5 ? 'poor' : d >= 3 ? 'fair' : 'good'
      add(l === 'good' ? 10 : l === 'fair' ? 6 : 2, 10)
      f.push({ level: l, title: `Pulso en reposo ${s.resting_hr} ppm (${d > 0 ? '+' : ''}${Math.round(d)} sobre tu habitual)`, text: d >= 3 ? `Tu habitual es ${Math.round(base.hr)} ppm. Un pulso elevado suele indicar cansancio acumulado, estrés, alcohol, cena tardía o que estás incubando algo: si se repite, baja la intensidad de los entrenos.` : `En línea con tu habitual (${Math.round(base.hr)} ppm): el cuerpo se ha recuperado bien.` })
    } else f.push({ level: 'info', title: `Pulso en reposo ${s.resting_hr} ppm`, text: `${s.resting_hr < 60 ? 'Bajo, típico de personas que hacen deporte.' : s.resting_hr <= 80 ? 'En rango normal para un adulto.' : 'Algo alto para estar en reposo.'} Con 5 noches registradas se compara con tu propio valor habitual, que es lo que de verdad indica recuperación.` })
  }
  if (s.avg_breath !== null) {
    const out = s.avg_breath < 12 || s.avg_breath > 20
    const d = base.breath !== null ? s.avg_breath - base.breath : null
    const l: Level = out || (d !== null && d >= 1.5) ? 'fair' : 'good'
    f.push({ level: l, title: `Respiración media ${fmtKg(s.avg_breath)} rpm${s.min_breath !== null ? ` (mínima ${fmtKg(s.min_breath)})` : ''}`, text: `${out ? 'Fuera del rango normal en reposo (12–20 rpm).' : 'Dentro del rango normal en reposo (12–20 rpm).'}${d !== null ? ` ${Math.abs(d) < 1 ? 'Igual que tu habitual' : d > 0 ? `${fmtKg(d)} rpm por encima de tu habitual: suele acompañar a un catarro, alergia o estrés` : `${fmtKg(-d)} rpm por debajo de tu habitual`} (${fmtKg(base.breath!)} rpm).` : ''}` })
  }
  const final = max ? Math.round((score / max) * 100) : 0
  const level: Level = final >= 80 ? 'good' : final >= 60 ? 'fair' : 'poor'
  return { score: final, level, label: final >= 85 ? 'Excelente' : final >= 75 ? 'Buena' : final >= 60 ? 'Regular' : 'Mala', findings: f }
}

export interface SleepWeek {
  nights: number
  avgMinutes: number | null
  avgScore: number | null
  /** Minutes below the goal summed over the nights logged. */
  debt: number
  /** Standard deviation of bedtime / wake-up in minutes. */
  bedtimeSd: number | null
  wakeSd: number | null
  avgBedtime: number | null
  avgWake: number | null
  avgHr: number | null
  findings: Finding[]
}
const sd = (xs: number[]) => {
  if (xs.length < 3) return null
  const m = mean(xs)!
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2))!)
}

/** The last `days` days up to `today`: averages, regularity and sleep debt. */
export function sleepPeriod(all: SleepLog[], today: string, goal: number, days = 7): SleepWeek {
  const from = addDaysKey(today, -(days - 1))
  const list = all.filter((l) => l.date >= from && l.date <= today)
  const beds = list.map((l) => bedtimeAxis(l.bedtime)).filter((x): x is number => x !== null)
  const wakes = list.map((l) => clock(l.wake_time)).filter((x): x is number => x !== null)
  const hrs = list.map((l) => l.resting_hr).filter((x): x is number => x !== null)
  const w: SleepWeek = {
    nights: list.length,
    avgMinutes: mean(list.map((l) => l.total_minutes)),
    avgScore: mean(list.map((l) => nightReport(l, all, goal).score)),
    debt: list.reduce((a, l) => a + Math.max(0, goal - l.total_minutes), 0),
    bedtimeSd: sd(beds),
    wakeSd: sd(wakes),
    avgBedtime: beds.length ? mean(beds)! + 18 * 60 : null,
    avgWake: mean(wakes),
    avgHr: mean(hrs),
    findings: [],
  }
  if (!list.length) return w
  const f = w.findings
  if (w.avgMinutes !== null)
    f.push({ level: w.avgMinutes >= 420 ? 'good' : w.avgMinutes >= 390 ? 'fair' : 'poor', title: `Media ${fmtHm(w.avgMinutes)} por noche`, text: w.avgMinutes >= 420 ? 'Duermes lo recomendado de media.' : 'Por debajo de 7 h de media: la falta de sueño acumulada afecta a la memoria, el apetito (más hambre al día siguiente) y la recuperación.' })
  if (w.debt > 0) f.push({ level: w.debt > 300 ? 'poor' : w.debt > 120 ? 'fair' : 'good', title: `Deuda de sueño: ${fmtHm(w.debt)}`, text: `Lo que te ha faltado frente a tu objetivo en las noches registradas. ${w.debt > 120 ? 'Recupérala poco a poco adelantando la hora de acostarte 20–30 min, no con siestas largas ni durmiendo mucho más el fin de semana.' : 'Pequeña: no te preocupes.'}` })
  if (w.bedtimeSd !== null) {
    const l: Level = w.bedtimeSd <= 30 ? 'good' : w.bedtimeSd <= 60 ? 'fair' : 'poor'
    f.push({ level: l, title: `Regularidad: ±${Math.round(w.bedtimeSd)} min al acostarte`, text: `Te acuestas de media a las ${fmtClock(w.avgBedtime!)}${w.avgWake !== null ? ` y te levantas a las ${fmtClock(w.avgWake)}` : ''}. ${l === 'good' ? 'Horario regular: es lo que más ayuda a dormir bien.' : 'Horario irregular: variar más de 30–60 min desajusta el reloj interno aunque duermas las mismas horas.'}` })
  }
  return w
}

// ------------------------------------------------------------------ steps
export interface StepSummary {
  avg7: number | null
  avg30: number | null
  daysAtGoal7: number
  km7: number
  /** Metres per step from the days with both numbers. */
  stride: number | null
  findings: Finding[]
}
export function stepSummary(all: StepLog[], today: string, goal: number): StepSummary {
  const last = (n: number) => all.filter((s) => s.date > addDaysKey(today, -n) && s.date <= today)
  const w = last(7)
  const m = last(30)
  const both = all.filter((s) => s.distance_km && s.steps > 0)
  const stride = both.length ? both.reduce((a, s) => a + s.distance_km!, 0) * 1000 / both.reduce((a, s) => a + s.steps, 0) : null
  const s: StepSummary = { avg7: mean(w.map((x) => x.steps)), avg30: mean(m.map((x) => x.steps)), daysAtGoal7: w.filter((x) => x.steps >= goal).length, km7: w.reduce((a, x) => a + (x.distance_km ?? (stride ? (x.steps * stride) / 1000 : 0)), 0), stride, findings: [] }
  if (s.avg7 !== null) {
    const a = s.avg7
    const level: Level = a >= goal ? 'good' : a >= 5000 ? 'fair' : 'poor'
    s.findings.push({ level, title: `${Math.round(a).toLocaleString('es-ES')} pasos de media esta semana`, text: `${a >= 10000 ? 'Muy activo.' : a >= 7500 ? 'Activo: a partir de ~7 500 pasos al día los estudios ya ven el mayor beneficio para la salud.' : a >= 5000 ? 'Poco activo: subir a 7 500–8 000 marca diferencia.' : 'Sedentario (< 5 000): intenta caminar 15–20 min extra al día.'} Has llegado a tu objetivo (${goal.toLocaleString('es-ES')}) ${s.daysAtGoal7} de 7 días.` })
    if (s.avg30 !== null && m.length >= 14 && Math.abs(a - s.avg30) / s.avg30 > 0.15)
      s.findings.push({ level: a > s.avg30 ? 'good' : 'fair', title: a > s.avg30 ? 'Más activo que tu media del mes' : 'Menos activo que tu media del mes', text: `Media de 30 días: ${Math.round(s.avg30).toLocaleString('es-ES')} pasos.` })
  }
  return s
}
