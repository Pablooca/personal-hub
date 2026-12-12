import { useEffect, useMemo, useState } from 'react'
import { CalendarCheck, Timer } from 'lucide-react'
import { Button, Card, cx } from '../../components/ui'
import { fromDateKey, toDateKey } from '../../lib/dates'
import { fmtDate } from '../../lib/format'
import { RUN_TYPE_SHORT, allOutTime, fmtDuration, fmtKm, fmtPace, goalPace } from '../../lib/running'
import type { RaceGoal } from '../../lib/types'
import { BLOCK_LABELS, blockEstimates, clock, easyPace, formatBlock, formatWorkout, parseWorkout, type BlockEstimate } from '../../lib/workout'
import { useData } from '../../state/data'

const KEY = 'ph-run-estimator'
const EXAMPLE = `5' calentamiento + 4x30" con 30" entre 150 y 200 pasos por minuto + 4x30" de aceleración gradual + 1 magic mile + 5' enfriamiento`

const SOURCE: Record<BlockEstimate['source'], string> = {
  split: 'registrado',
  target: 'ritmo objetivo',
  fitness: 'a tope, según tu forma',
  guess: 'según tus rodajes',
}

/** "How long will this session take?": type it the way the coach wrote it. */
export function EstimatorPanel({ goal }: { goal: RaceGoal }) {
  const { data } = useData()
  const today = toDateKey(new Date())
  const [text, setText] = useState(() => localStorage.getItem(KEY) ?? '')
  useEffect(() => localStorage.setItem(KEY, text), [text])

  const easy = useMemo(() => easyPace(data.runs, goalPace(goal)), [data.runs, goal])
  const todays = data.run_plan.find((p) => p.goal_id === goal.id && p.date === today && p.blocks.length)
  const parsed = useMemo(() => parseWorkout(text), [text])
  const fit = useMemo(() => {
    const cache = new Map<number, ReturnType<typeof allOutTime>>()
    const get = (km: number) => {
      const k = Math.round(km * 1000)
      if (!cache.has(k)) cache.set(k, allOutTime(data.runs, km, today))
      return cache.get(k)!
    }
    return get
  }, [data.runs, today])
  const rows = useMemo(() => blockEstimates(parsed.blocks, easy, (km) => fit(km)?.time ?? null), [parsed.blocks, easy, fit])
  const est = rows.filter((r): r is BlockEstimate => r !== null)
  const total = est.reduce((a, e) => a + e.seconds, 0)
  const km = est.reduce((a, e) => a + e.km, 0)
  const allOutBasis = parsed.blocks.find((b) => b.all_out && b.unit === 'm')
  const basis = allOutBasis ? fit(allOutBasis.amount / 1000)?.basis : null
  const end = new Date(Date.now() + total * 1000).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card title="¿Cuánto voy a tardar?" action={<Timer className="size-4 text-faint" />}>
        <label className="eyebrow mb-1 block" htmlFor="est-text">
          Escribe el entrenamiento tal cual
        </label>
        <textarea id="est-text" className="field min-h-28 w-full" value={text} onChange={(e) => setText(e.target.value)} placeholder={EXAMPLE} />
        <div className="mt-2 flex flex-wrap gap-2">
          {todays && (
            <Button size="sm" onClick={() => setText(formatWorkout(todays.blocks))}>
              <CalendarCheck className="size-3.5" /> Sesión de hoy del planning
            </Button>
          )}
          {!text.trim() && (
            <Button size="sm" onClick={() => setText(EXAMPLE)}>
              Probar con un ejemplo
            </Button>
          )}
          {text.trim() && (
            <Button size="sm" variant="ghost" onClick={() => setText('')}>
              Borrar
            </Button>
          )}
        </div>
        {parsed.errors.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm text-amber-800 dark:text-amber-300">
            {parsed.errors.map((e) => (
              <li key={e}>{e.charAt(0).toUpperCase() + e.slice(1)}</li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-muted">
          Separa los bloques con «+» o en líneas distintas. Entiende calentamiento, cortas («4x30" con 30"»), aceleración gradual, series («6x800 a 4:45 r3'»), cuestas, rodajes, enfriamiento, «magic mile» y «a tope». La cadencia (pasos por minuto) no cambia el tiempo, así que se ignora.
        </p>
      </Card>

      <Card title="Estimación">
        {!est.length ? (
          <p className="text-sm text-muted">Escribe un entrenamiento para ver cuánto te llevará.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
              <div>
                <div className="eyebrow">Tiempo total</div>
                <div className="num text-3xl font-semibold">≈ {fmtDuration(Math.round(total))}</div>
              </div>
              <div>
                <div className="eyebrow">Distancia</div>
                <div className="num text-lg font-semibold">≈ {fmtKm(km)} km</div>
              </div>
              <div>
                <div className="eyebrow">Si sales ahora</div>
                <div className="num text-lg font-semibold">acabas a las {end}</div>
              </div>
            </div>
            <ol className="mt-4 divide-y divide-line">
              {parsed.blocks.map((b, i) => {
                const e = rows[i]
                if (!e) return null
                return (
                  <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-2">
                    <span className="min-w-0 text-sm">
                      <span className="font-medium">{b.all_out ? 'Test a tope' : BLOCK_LABELS[b.kind]}</span> <span className="text-muted">· {formatBlock(b)}</span>
                    </span>
                    <span className="num text-right text-sm font-semibold">{clock(e.seconds)}</span>
                    <span className={cx('col-span-2 text-xs', e.source === 'fitness' ? 'text-accent' : 'text-faint')}>
                      {b.unit === 's' && e.source === 'guess' ? `≈ ${fmtKm(e.km)} km` : `${fmtPace(e.pace)}/km`} ({SOURCE[e.source]})
                      {e.rest_s > 0 && ` · ${clock(e.rest_s)} de recuperación`}
                    </span>
                  </li>
                )
              })}
            </ol>
            <p className="mt-3 text-xs text-muted">
              Rodaje suave a {fmtPace(easy)}/km (mediana de tus últimos rodajes); cortas y aceleraciones al 80 % de ese tiempo por km.
              {basis && (
                <>
                  {' '}
                  Lo que va a tope sale de tu mejor esfuerzo reciente ({fmtKm(basis.km)} km {basis.reps ? 'de series' : RUN_TYPE_SHORT[basis.run.type].toLowerCase()} del {fmtDate(fromDateKey(basis.run.date))}) con la fórmula de Riegel.
                </>
              )}{' '}
              No cuenta las pausas entre bloques.
            </p>
          </>
        )}
      </Card>
    </div>
  )
}
