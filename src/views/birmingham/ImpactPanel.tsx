import { useMemo, useState } from 'react'
import { Target } from 'lucide-react'
import { Button, Card, Segmented, cx } from '../../components/ui'
import { day2 } from '../../lib/pokemon/meta'
import { useData } from '../../state/data'
import { DeckIcons } from '../pokemon/parts'
import { useBirmingham } from './context'
import { pct, rec3Text } from './shared'
import { DeckSelect } from './ui'

type Sort = 'impact' | 'ev' | 'share'
const SHOWN = 15

/**
 * Expected value of every matchup: share × my win rate, and how many points of Day 2 chance
 * each one costs or gives. The worst ones are where a tech card pays off.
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
    return res.rivals.map((r) => {
      const share = shares.get(r.deck.id) ?? r.share
      const wr = (r.o.win + r.o.tie / 3) * 100
      return { ...r, share, wr, ev: (share * wr) / 100, edge: (share * (wr - 50)) / 100 }
    })
  }, [ev, file, meta, rounds, need, fields, shares])
  if (!ev) return <DeckSelect decks={data.tcg_decks} value={deckId} onChange={setDeckId} />
  const sorted = [...rows].sort((a, b) => (sort === 'impact' ? a.impact - b.impact : sort === 'ev' ? a.edge - b.edge : b.share - a.share))
  const worst = [...rows].sort((a, b) => a.impact - b.impact).filter((r) => r.impact < -0.1).slice(0, 3)
  const shown = all ? sorted : sorted.slice(0, SHOWN)
  const cols = 'grid grid-cols-[minmax(0,1fr)_3.4rem_3.4rem_3.8rem] sm:grid-cols-[minmax(0,1fr)_4rem_4.5rem_4.5rem_4.5rem_5rem] items-center gap-x-2'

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
            { value: 'impact', label: 'Impacto en Day 2' },
            { value: 'ev', label: 'EV' },
            { value: 'share', label: 'Uso' },
          ]}
        />
      </div>
      {worst.length > 0 && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/5 p-3 text-sm">
          <Target className="mt-0.5 size-4 shrink-0 text-rose-600" />
          <span>
            <b>Dónde merece la pena un tech:</b> {worst.map((r) => `${r.deck.name} (${r.impact.toLocaleString('es-ES', { maximumFractionDigits: 1 })} pts de Day 2, ${pct(r.wr, 0)})`).join(' · ')}. Subir uno de ellos al 50 % recupera esos puntos.
          </span>
        </div>
      )}
      <Card bodyClass="p-0">
        <div className={cx(cols, 'border-b border-line px-4 py-2 text-right text-[11px] text-muted')}>
          <span className="text-left">Rival</span>
          <span>Uso</span>
          <span>Mi WR</span>
          <span className="max-sm:hidden">EV</span>
          <span className="max-sm:hidden">Ventaja</span>
          <span>Impacto</span>
        </div>
        <ul className="divide-y divide-line">
          {shown.map((r) => {
            const mine = ev.stats.byRival.get(r.deck.id)
            return (
              <li key={r.deck.id} className={cx(cols, 'num px-4 py-1.5 text-right text-sm')}>
                <span className="flex min-w-0 items-center gap-2 text-left">
                  <DeckIcons icons={r.deck.icons} size={22} />
                  <span className="min-w-0">
                    <span className="block truncate">{r.deck.name}</span>
                    <span className="block text-[11px] text-faint">{mine ? `tú: ${rec3Text(mine)}` : 'sin partidas tuyas'}</span>
                  </span>
                </span>
                <span>{pct(r.share, r.share < 1 ? 2 : 1)}</span>
                <span className={cx('font-semibold', r.wr >= 55 ? 'text-emerald-600 dark:text-emerald-400' : r.wr < 45 && 'text-rose-600 dark:text-rose-400')}>{pct(r.wr, 0)}</span>
                <span className="max-sm:hidden">{r.ev.toLocaleString('es-ES', { maximumFractionDigits: 2 })}</span>
                <span className={cx('max-sm:hidden', r.edge > 0.05 ? 'text-emerald-600 dark:text-emerald-400' : r.edge < -0.05 && 'text-rose-600 dark:text-rose-400')}>
                  {r.edge > 0 ? '+' : ''}
                  {r.edge.toLocaleString('es-ES', { maximumFractionDigits: 2 })}
                </span>
                <span className={cx('font-semibold', r.impact > 0.1 ? 'text-emerald-600 dark:text-emerald-400' : r.impact < -0.1 && 'text-rose-600 dark:text-rose-400')}>
                  {r.impact > 0 ? '+' : ''}
                  {r.impact.toLocaleString('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}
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
      <p className="text-xs text-muted">EV: uso × mi winrate (puntos de winrate total que aporta ese rival). Ventaja: lo que aporta por encima o por debajo del 50 %. Impacto: puntos de probabilidad de Day 2 que ganas o pierdes por ese emparejamiento frente a jugarlo a tu media ({rounds} rondas, {need}+ puntos).</p>
    </div>
  )
}
