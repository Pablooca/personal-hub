import { addDays, toDateKey } from '../lib/dates'
import { uid } from '../lib/format'
import type { Dataset, SleepLog, StepLog, WeightLog } from '../lib/types'

/** Ten fictional weeks of weigh-ins, nights and steps for Demo Mode (deterministic). */
export function buildDemoHealth(today: Date): Pick<Dataset, 'health_profile' | 'weight_logs' | 'sleep_logs' | 'step_logs'> {
  const now = new Date().toISOString()
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const weight_logs: WeightLog[] = []
  const sleep_logs: SleepLog[] = []
  const step_logs: StepLog[] = []
  const hm = (m: number) => `${String(Math.floor(((m % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`
  for (let i = 70; i >= 0; i--) {
    const d = addDays(today, -i)
    const date = toDateKey(d)
    const weekend = d.getDay() === 0 || d.getDay() === 6
    if (i % 2 === 0 || rnd() < 0.3) weight_logs.push({ id: uid(), date, time: hm(7 * 60 + 40 + Math.round(rnd() * 40)), weight_kg: Math.round((79.6 - (70 - i) * 0.035 + (rnd() - 0.5) * 0.9) * 10) / 10, notes: '', created_at: now })
    {
      const bed = 23 * 60 + 15 + Math.round((rnd() - 0.4) * 70) + (weekend ? 50 : 0)
      const asleep = Math.round(390 + rnd() * 110 + (weekend ? 30 : 0))
      const lat = 8 + Math.round(rnd() * 25)
      const deep = Math.round(asleep * (0.1 + rnd() * 0.1))
      const rem = Math.round(asleep * (0.16 + rnd() * 0.09))
      const late = rnd() < 0.12
      sleep_logs.push({ id: uid(), date, total_minutes: asleep, deep_minutes: deep, light_minutes: asleep - deep - rem, rem_minutes: rem, bedtime: hm(bed), wake_time: hm(bed + asleep + lat), resting_hr: 52 + Math.round(rnd() * 4) + (late ? 6 : 0), avg_breath: Math.round((13.6 + rnd() * 1.2 + (late ? 1.2 : 0)) * 10) / 10, min_breath: Math.round((11.2 + rnd()) * 10) / 10, notes: '', created_at: now })
    }
    if (i > 0) {
      const steps = Math.round(5200 + rnd() * 7000 + (weekend ? 1500 : 0))
      step_logs.push({ id: uid(), date, steps, distance_km: Math.round(steps * 0.00072 * 100) / 100, created_at: now })
    }
  }
  return { health_profile: [{ id: uid(), height_cm: 178, target_weight: 75, step_goal: 8000, sleep_goal_minutes: 480, created_at: now }], weight_logs, sleep_logs, step_logs }
}
