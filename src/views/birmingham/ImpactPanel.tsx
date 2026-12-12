import { useMemo, useState } from 'react'
import { TrendingDown, TrendingUp } from 'lucide-react'
import { Button, Card, Segmented, cx } from '../../components/ui'
import { day2 } from '../../lib/pokemon/meta'
import { useData } from '../../state/data'
import { DeckIcons } from '../pokemon/parts'
import { useBirmingham } from './context'
import { pct, rec3Text } from './shared'
import { DeckSelect } from './ui'

type Sort = 'impact' | 'share'
const SHOWN = 15
const n1 = (v: number) => v.toLocaleString('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 })
/** "1 de cada N rondas" for a field share in %. */
const oneIn = (share: number) => (share >= 50 ? 'más de la mitad' : `1 de cada ${Math.max(2, Math.round(100 / Math.max(share, 0.01)))}`)

/**
 * How much each matchup moves my Day 2 chance. For every rival: how often it shows up, how often I beat it
 * and how many points of Day 2 probability I win or lose against playing it at my average.
 */
export function ImpactPanel() {
  const { data } = useData()
  const { deckId, setDeckId, evaluate, file, meta, fields, shares, rounds, need } = useBirmingham()
  const [sort, setSort] = useState<Sort>('impact')
  const [all, setAll] = useState(false)
  const deck = data.tcg_decks.find((d) => d.id === deckId) ?? null
  const ev = deck ? evaluate(deck) : null
  const rows = useMemo(() => {
    if (!ev) return []
    const res = day2(file, meta, ev.archetype, ev.stats.weighted, rounds, need, fields)
    return res.rivals.map((r) => ({ ...r, share: shares.get(r.deck.id) ?? r.share, wr: (r.o.win + r.o.tie / 3) * 100 }))
  }, [ev, file, meta, rounds, need, fields, shares])
  if (!ev) return <DeckSelect decks={data.tcg_decks} value={deckId} onChange={setDeckId} />
  const sorted = [...rows].sort((a, b) => (sort === 'impact' ? a.impact - b.impact : b.share - a.share))
  const worst = [...rows].sort((a, b) => a.impact - b.impact).filter((r) => r.impact <= -0.1).slice(0, 3)
  const best = [...rows].sort((a, b) => b.impact - a.impact).filter((r) => r.impact >= 0.1).slice(0, 3)
  const shown = all ? sorted : sorted.slice(0, SHOWN)
  const chance = ev.mc.day2 * 100
  const example = worst[0] ?? best[0]
  const mineGames = ev.stats.games
  const names = (rs: typeof rows) => rs.map((r) => `${r.deck.name} (${r.impact > 0 ? '+' : ''}${n1(r.impact)})`).join(', ')
  const cols = 'grid grid-cols-[minmax(0,1fr)_3.3rem_2.7rem_3.2rem] sm:grid-cols-[minmax(0,1fr)_8.5rem_5rem_7rem] items-center gap-x-2'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-64">
          <DeckSelect decks={data.tcg_decks} value={deckId} onChange={setDeckId} />
        </div>
        <Segmented<Sort>
          value={sort}
          onChange={setSort}
          options={[
            { value: 'impact', label: 'Los que más me restan' },
            { value: 'share', label: 'Los que más salen' },
          ]}
        />
      </div>

      <Card title="Cómo leerlo">
        <div className="space-y-2 text-sm">
          <p>
            Con {deck!.name} pasas el corte ({need} puntos en {rounds} rondas) el <b>{pct(chance)}</b> de las veces. Cada fila dice cuánto cambia ese porcentaje por culpa (o gracias) a un rival concreto.
          </p>
          {example && (
            <p className="rounded-lg bg-surface-2 p-2">
              Ejemplo: <b>{example.deck.name}</b> sale en {oneIn(example.share)} rondas y le ganas el {pct(example.wr, 0)} de las veces. Su impacto es <b>{example.impact > 0 ? '+' : ''}{n1(example.impact)}</b>: si contra él jugases a tu nivel medio, tu Day 2 sería {pct(chance - example.impact)} en lugar de {pct(chance)}.
            </p>
          )}
          <ul className="list-disc space-y-1 pl-5 text-muted">
            <li><b className="text-fg">Número negativo (rojo):</b> ese cruce te quita Day 2. Es donde un cambio en la lista o practicar el emparejamiento rinde más.</li>
            <li><b className="text-fg">Número positivo (verde):</b> ese cruce te da Day 2; no sacrifiques cartas que lo sostienen.</li>
            <li><b className="text-fg">Cerca de 0:</b> o lo juegas a tu media o sale tan poco que da igual.</li>
            <li>Un rival muy jugado con winrate algo bajo puede restar más que uno raro con winrate pésimo: cuenta el uso y el winrate a la vez.</li>
          </ul>
          <p className="text-xs text-muted">
            {mineGames === 0
              ? 'Aún no tienes partidas desde el inicio del entreno: el winrate de cada cruce es el de tu arquetipo en los torneos reales de Limitless. Cambiará a medida que registres partidas.'
              : `El winrate mezcla los torneos reales de Limitless con tus ${mineGames} partidas; cuantas más juegues contra un rival, más pesa lo tuyo.`}
          </p>
        </div>
      </Card>

      {(worst.length > 0 || best.length > 0) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {worst.length > 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/5 p-3 text-sm">
              <TrendingDown className="mt-0.5 size-4 shrink-0 text-rose-600" />
              <span>
                <b>Te restan más:</b> {names(worst)}. Mejorar uno de ellos hasta tu media te devuelve esos puntos de Day 2.
              </span>
            </div>
          )}
          {best.length > 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-3 text-sm">
              <TrendingUp className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              <span>
                <b>Te suman más:</b> {names(best)}. Protege lo que te hace ganar estos cruces.
              </span>
            </div>
          )}
        </div>
      )}

      <Card bodyClass="p-0">
        <div className={cx(cols, 'border-b border-line px-4 py-2 text-right text-[11px] text-muted')}>
          <span className="text-left">Rival</span>
          <span>Te lo cruzas</span>
          <span>Le ganas</span>
          <span>Tu Day 2</span>
        </div>
        <ul className="divide-y divide-line">
          {shown.map((r) => {
            const mine = ev.stats.byRival.get(r.deck.id)
            return (
              <li key={r.deck.id} className={cx(cols, 'num px-3 py-1.5 text-right text-sm sm:px-4')}>
                <span className="flex min-w-0 items-center gap-2 text-left">
                  <span className="max-sm:hidden"><DeckIcons icons={r.deck.icons} size={22} /></span>
                  <span className="min-w-0 font-sans">
                    <span className="block truncate">{r.deck.name}</span>
                    <span className="block truncate text-[11px] text-faint">{mine ? `tus partidas: ${rec3Text(mine)}` : 'sin partidas tuyas'}</span>
                  </span>
                </span>
                <span>
                  <span className="block">{pct(r.share, r.share < 1 ? 2 : 1)}</span>
                  <span className="block text-[10px] text-faint max-sm:hidden">{oneIn(r.share)} rondas</span>
                </span>
                <span className={cx('font-semibold', r.wr >= 55 ? 'text-emerald-600 dark:text-emerald-400' : r.wr < 45 && 'text-rose-600 dark:text-rose-400')}>{pct(r.wr, 0)}</span>
                <span className={cx('font-semibold', r.impact >= 0.1 ? 'text-emerald-600 dark:text-emerald-400' : r.impact <= -0.1 && 'text-rose-600 dark:text-rose-400')}>
                  {r.impact > 0 ? '+' : ''}
                  {n1(r.impact)}<span className="max-sm:hidden"> pts</span>
                </span>
              </li>
            )
          })}
        </ul>
        {sorted.length > SHOWN && (
          <div className="px-4 py-2">
            <Button size="sm" variant="ghost" onClick={() => setAll((x) => !x)}>
              {all ? 'Ver menos' : `Ver los ${sorted.length} rivales`}
            </Button>
          </div>
        )}
      </Card>
      <p className="text-xs text-muted">«Te lo cruzas»: uso proyectado en Birmingham. «Le ganas»: probabilidad de ganar ese emparejamiento (un empate cuenta como un tercio). «Tu Day 2»: puntos de porcentaje de pasar el corte que ganas o pierdes con ese rival frente a jugarlo a tu winrate medio.</p>
    </div>
  )
}
