/**
 * Day-by-day training plan to the Birmingham Regional, made for the Pokémon TCG Live ladder:
 * pairings are random, so goals are volume with the testing pool, consistency, resource
 * management and decisions; never "play against deck X today". Pure.
 */
export type PhaseId = 'explore' | 'decide' | 'focus' | 'tune' | 'freeze' | 'travel' | 'event'
export interface Phase {
  id: PhaseId
  label: string
  /** What the phase is for, in one line. */
  goal: string
}
export const PHASES: Record<PhaseId, Phase> = {
  explore: { id: 'explore', label: 'Exploración', goal: 'Volumen repartido entre los mazos activos del pool para compararlos con datos.' },
  decide: { id: 'decide', label: 'Decisión', goal: 'Cerrar la comparativa y elegir mazo el domingo 3 de enero.' },
  focus: { id: 'focus', label: 'Especialización', goal: 'Un solo mazo: miles de decisiones repetidas hasta que salgan solas.' },
  tune: { id: 'tune', label: 'Ajuste fino', goal: 'Probar techs como versiones nuevas y congelar la lista el 24 de enero.' },
  freeze: { id: 'freeze', label: 'Lista congelada', goal: 'Poco volumen, cero cambios: repasar notas y llegar fresco.' },
  travel: { id: 'travel', label: 'Viaje', goal: 'Descanso mental.' },
  event: { id: 'event', label: 'Regional', goal: '8 rondas suizas: 16 puntos para Day 2.' },
}

export type DayKind = 'ladder' | 'long' | 'review' | 'light' | 'rest' | 'milestone' | 'travel' | 'event'
export interface PlanDay {
  date: string
  phase: PhaseId
  kind: DayKind
  /** Ladder games to play (0 = none). */
  games: number
  title: string
  tasks: string[]
}

export interface PlanOptions {
  event: string // Day 1, YYYY-MM-DD
  deckLock: string
  listLock: string
  /** Christmas holidays (no classes), inclusive. */
  holidays: [string, string]
  /** Days with family plans: only a light session. */
  light: string[]
  /** Number of decks in the testing pool (volume is split among them). */
  pool: number
}

export const DEFAULT_PLAN: PlanOptions = {
  event: '2027-01-30',
  deckLock: '2027-01-03',
  listLock: '2027-01-24',
  holidays: ['2026-12-19', '2027-01-06'],
  light: ['2026-12-24', '2026-12-25', '2026-12-31', '2027-01-01', '2027-01-06'],
  pool: 2,
}

const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const weekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay() // 0 = Sunday

/** Weekly rotation of skill blocks (by weekday), so no day is "just play". */
const SKILLS: Record<number, string> = {
  1: 'Revisa las derrotas de la semana pasada etiquetadas como Brick o Mulligan: ¿falta un Básico, un buscador o sobra una carta lenta?',
  2: 'Gestión de recursos: antes de cada turno clave cuenta premios, cartas en mano y outs a un Iono o un Judge en tu contra.',
  3: 'Decisiones de salida: anota en cada partida si fuiste 1.º o 2.º y si, con lo que sabes, habrías elegido lo mismo.',
  4: 'Mapa de premios: en cada partida decide en el turno 2 tu ruta (2-2-2, 1-2-3…) y comprueba al final si la seguiste.',
  5: 'Reloj: juega con un objetivo de tiempo por turno; en BO3 de 50 minutos un empate (5-2-1) entra y una derrota (5-3-0) no.',
  6: 'Sesión larga: bloques de 3 partidas seguidas, 5 minutos de pausa entre bloques, como las rondas del torneo.',
  0: 'Repaso semanal: winrate por mazo, consistencia y auto-derrotas en Hoy; apunta 3 errores que no quieres repetir.',
}

export function trainingPlan(from: string, o: PlanOptions = DEFAULT_PLAN): PlanDay[] {
  const days: PlanDay[] = []
  const end = addDays(o.event, 1)
  const pool = Math.max(1, o.pool)
  for (let day = from; day <= end; day = addDays(day, 1)) {
    const wd = weekday(day)
    const weekend = wd === 0 || wd === 6
    const holiday = day >= o.holidays[0] && day <= o.holidays[1]
    const light = o.light.includes(day)
    const phase: PhaseId = day >= o.event ? 'event' : day === addDays(o.event, -1) ? 'travel' : day > o.listLock ? 'freeze' : day > o.deckLock ? (day >= addDays(o.listLock, -6) ? 'tune' : 'focus') : day >= addDays(o.deckLock, -6) ? 'decide' : 'explore'
    const base = weekend ? 10 : holiday ? 8 : 4
    const mk = (kind: DayKind, games: number, title: string, tasks: string[]): PlanDay => ({ date: day, phase, kind, games, title, tasks })
    const split = (n: number) => (pool > 1 ? `${n} partidas de ladder repartidas entre los ${pool} mazos activos (≈ ${Math.ceil(n / pool)} con cada uno), registradas con su log.` : `${n} partidas de ladder con tu mazo, registradas con su log.`)

    if (phase === 'event') days.push(mk('event', 0, day === o.event ? 'Day 1 · Regional de Birmingham' : 'Day 2 (si pasas) · Regional de Birmingham', ['Desayuno fuerte, agua y snacks; repasa tus fichas de emparejamiento entre rondas.', 'Anota cada ronda (rival, resultado, 1.º/2.º) para analizarlo después.']))
    else if (phase === 'travel') days.push(mk('travel', 0, 'Viaje y descanso', ['Nada de ladder: comprueba lista en RK9, sleeves, dados, contador de daño y documentación.', 'Duerme 8 horas.']))
    else if (day === o.deckLock) days.push(mk('milestone', 6, 'Elige mazo', ['Compara el pool en Hoy (probabilidad de Day 2, consistencia, muestra) y elige uno.', 'Marca el elegido como Activo y el resto En pausa.', split(6)]))
    else if (day === o.listLock) days.push(mk('milestone', 6, 'Congela la lista', ['Elige la versión final con la comparativa (Day 2 y consistencia) y regístrala en RK9 cuando abra.', 'A partir de mañana no se cambia ni una carta.', split(6)]))
    else if (light) days.push(mk('light', 2, 'Día suave', ['2 partidas solo si te apetece; si no, descanso.', 'Lee tus notas de errores: 10 minutos.']))
    else if (phase === 'freeze') {
      const g = day === addDays(o.event, -2) ? 2 : 4
      days.push(mk('light', g, 'Lista congelada: mantener el ritmo', [`${g} partidas tranquilas con la lista final, sin cambiar cartas.`, 'Repasa tus fichas de emparejamiento y los errores marcados en las notas.', 'Prioriza dormir bien.']))
    } else if (phase === 'tune') {
      days.push(mk(weekend ? 'long' : 'ladder', base, weekend ? 'Testeo de techs (sesión larga)' : 'Testeo de techs', ['Cada tech es una versión nueva del mazo (v2, v3…): juega al menos 10 partidas con ella antes de juzgarla.', split(base).replace('repartidas entre los', 'con tu mazo; si pruebas un tech, repártelas entre las').replace(/ \(≈.*\)/, ''), 'Mira en Impacto si el emparejamiento que querías mejorar ha subido.']))
    } else if (wd === 0) {
      days.push(mk('review', Math.round(base * 0.6), 'Repaso semanal + sesión corta', [SKILLS[0], split(Math.round(base * 0.6))]))
    } else {
      const title = phase === 'explore' ? (weekend ? 'Sesión larga de comparación' : 'Volumen con el pool') : phase === 'decide' ? 'Desempatar el pool' : weekend ? 'Sesión larga con tu mazo' : 'Volumen con tu mazo'
      const tasks = [phase === 'focus' ? `${base} partidas de ladder con tu mazo, registradas con su log.` : split(base), SKILLS[wd]]
      if (phase === 'decide') tasks.push('Prioriza el mazo con menos partidas en la comparativa hasta igualar la muestra.')
      days.push(mk(weekend ? 'long' : 'ladder', base, title, tasks))
    }
  }
  return days
}

/** Games of the plan from `from` to `to` (inclusive). */
export const plannedGames = (plan: readonly PlanDay[], from: string, to: string) => plan.filter((d) => d.date >= from && d.date <= to).reduce((a, d) => a + d.games, 0)
