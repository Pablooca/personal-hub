import { useMemo } from 'react'
import { Card, cx } from '../../components/ui'
import { recencyWeights } from '../../lib/pokemon/meta'
import { light } from '../../lib/pokemon/training'
import { useData } from '../../state/data'
import { DeckIcons } from '../pokemon/parts'
import { useBirmingham } from './context'
import { pct } from './shared'
import { DeckSelect, Kpi, Light } from './ui'

/** Monte Carlo of 10 000 Swiss tournaments for one of my lists against the fixed Birmingham projection. */
export function Day2Panel() {
  const { data } = useData()
  const { deckId, setDeckId, evaluate, rounds, need, meta, real, from } = useBirmingham()
  const deck = data.tcg_decks.find((d) => d.id === deckId) ?? null
  const ev = deck ? evaluate(deck) : null
  const weights = useMemo(() => recencyWeights(meta.events), [meta.events])
  const top = meta.decks.slice(0, 12)
  const noGames = ev?.stats.games === 0

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-56 flex-1 sm:max-w-sm">
          <span className="label">Mi lista</span>
          <DeckSelect decks={data.tcg_decks} value={deckId} onChange={setDeckId} />
        </label>
        <p className="text-sm text-muted">
          Estructura real: <b className="text-fg">{rounds} rondas, {need} puntos</b> para Day 2 (igual en los {real.agree} torneos de la temporada, de {real.minPlayers.toLocaleString('es-ES')} a {real.maxPlayers.toLocaleString('es-ES')} Máster).
        </p>
      </div>

      {ev && (
        <>
          {noGames && (
            <p className="rounded-lg border border-line bg-surface-2 p-3 text-sm text-muted">
              Aún no has jugado partidas con esta lista desde el {from.slice(8)}/{from.slice(5, 7)}. Lo que ves es la <b className="text-fg">base de su arquetipo{ev.archetype ? ` (${ev.archetype.name})` : ''}</b> con los resultados reales de los torneos; se irá ajustando a ti con cada partida que registres.
            </p>
          )}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi strong label={`Day 2 (${need}+ puntos)`} value={pct(ev.mc.day2 * 100)} hint={<Light value={light(ev.mc.day2 * 100, meta.conv)} />} />
            <Kpi label={`Day 2 cómodo (${need + 3}+)`} value={pct(ev.mc.comfy * 100)} hint={rounds === 8 ? '6-1-1 o mejor' : `${need + 3} puntos o más`} />
            <Kpi label="Puntos esperados" value={ev.mc.meanPoints.toLocaleString('es-ES', { maximumFractionDigits: 1 })} hint={`± ${ev.mc.sdPoints.toLocaleString('es-ES', { maximumFractionDigits: 1 })} (desviación típica)`} />
            <Kpi label="Índice de volatilidad" value={ev.volatility.toLocaleString('es-ES', { maximumFractionDigits: 1 })} tone={ev.volatility > 18 ? 'warn' : undefined} hint={ev.volatility < 10 ? 'Baja: juega parejo contra todos' : ev.volatility > 18 ? 'Alta: depende de los cruces' : 'Media'} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Récords finales más probables">
              <ul className="space-y-1">
                {ev.mc.records.slice(0, 10).map((r) => (
                  <li key={r.record} className="grid grid-cols-[3.5rem_minmax(0,1fr)_3.5rem] items-center gap-2 text-sm">
                    <span className={cx('num font-semibold', r.day2 ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted')}>{r.record}</span>
                    <span className="h-3 overflow-hidden rounded bg-surface-2">
                      <span className={cx('block h-full rounded', r.day2 ? 'bg-emerald-500' : 'bg-line-strong')} style={{ width: `${(r.share / ev.mc.records[0].share) * 100}%` }} />
                    </span>
                    <span className="num text-right text-xs">{pct(r.share * 100)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[11px] text-muted">Récord victorias-derrotas-empates. En verde, los que pasan a Day 2. {ev.mc.sims.toLocaleString('es-ES')} torneos simulados.</p>
            </Card>

            <Card title="Meta proyectado para Birmingham">
              <ul className="space-y-1">
                {top.map((d) => (
                  <li key={d.id} className="grid grid-cols-[minmax(0,1fr)_3.6rem_3.6rem] items-center gap-2 text-sm">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <DeckIcons icons={d.icons} size={18} /> <span className="truncate">{d.name}</span>
                    </span>
                    <span className="num text-right font-semibold">{pct(d.p1)}</span>
                    <span className="num text-right text-xs text-muted">{pct(d.d1)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[11px] text-muted">
                Primera columna: uso proyectado; segunda: uso medio real. La proyección es fija y sale de los torneos del formato actual, con más peso para los recientes:{' '}
                {meta.events.map((e) => `${e.name.replace(/^(Regional|Internacional|Special Event) /, '')} ×${(weights.get(e.id) ?? 0).toLocaleString('es-ES', { maximumFractionDigits: 2 })}`).join(', ')}.
              </p>
            </Card>
          </div>
          <p className="text-xs text-muted">
            Cada torneo simulado juega {rounds} rondas. El rival de cada ronda se sortea con el meta proyectado (en las últimas rondas, con el de Day 2, porque en la burbuja te cruzas con lo que convierte) y el resultado sale de los emparejamientos reales de Limitless, corregidos con tus partidas. La volatilidad es la desviación típica de tus winrates por emparejamiento, ponderada por su uso.
          </p>
        </>
      )}
    </div>
  )
}
