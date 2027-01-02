import { useMemo } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from '../../components/ui'
import { familyOf } from '../../lib/pokemon/family'
import { aggregate } from '../../lib/pokemon/meta'
import { FEW_MATCHES, ownMatchups } from '../../lib/pokemon/ownMatchups'
import { matchesOf, recordText } from '../../lib/pokemon/stats'
import { MATCHUP_MIN } from '../../lib/pokemon/training'
import { useData } from '../../state/data'
import { rivalOf } from '../birmingham/shared'
import { useMeta } from '../birmingham/useMeta'
import { ShortList } from '../overview/ShortList'
import { DeckIcons } from './parts'

const games = (n: number) => `${n} ${n === 1 ? 'partida' : 'partidas'}`

/**
 * Chance of winning a round worked out from my record against each archetype of the metagame (TCG).
 * It is only a proposal: nothing changes until «Usar» is pressed.
 */
export function OwnMatchups({ deckId, current, onUse }: { deckId: string; current: number; onUse: (pct: number) => void }) {
  const { data } = useData()
  const meta = useMeta()
  const family = useMemo(() => familyOf(data.tcg_decks, deckId), [data.tcg_decks, deckId])
  const own = useMemo(() => {
    if (!meta) return null
    const ids = new Set([deckId, ...family.map((d) => d.id)])
    const ms = matchesOf(data.tournaments, data.tournament_rounds, data.pokemon_matches).filter((m) => m.t.game === 'tcg' && !!m.t.deck_id && ids.has(m.t.deck_id))
    return ownMatchups(ms, (r) => rivalOf(meta, r).rival, aggregate(meta, meta.current === 'ALL' ? 'ALL' : 'DRI').decks)
  }, [meta, deckId, family, data.tournaments, data.tournament_rounds, data.pokemon_matches])

  if (!meta || !own) return <p className="text-sm text-muted">Cargando el metajuego…</p>
  const name = family.find((d) => d.id === deckId)?.name ?? 'este mazo'
  const whose = `«${name}»${family.length > 1 ? ` y sus otras versiones (${family.length} mazos)` : ''}`
  if (!own.n)
    return (
      <p className="text-sm text-muted">
        Sin partidas con ganador contra mazos del metajuego con {whose}. {own.outside > 0 && `Hay ${games(own.outside)} contra otros mazos o sin identificar.`}
      </p>
    )
  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="num text-2xl font-semibold">{own.pct} %</div>
          <p className="text-xs text-muted">de ganar una ronda{own.ties > 0 && ', si no hay empate'}</p>
        </div>
        <Button size="sm" variant={current === own.pct ? 'secondary' : 'primary'} disabled={current === own.pct} onClick={() => onUse(own.pct)}>
          {current === own.pct ? 'En uso' : `Usar ${own.pct} %`}
        </Button>
      </div>
      <p className="text-xs text-muted">
        Basado en <strong className="num font-semibold text-fg">{games(own.n)}</strong> con ganador de {whose} contra {own.rivals.length === 1 ? 'un arquetipo' : `${own.rivals.length} arquetipos`}, el <span className="num">{Math.round(own.covered)} %</span> del metajuego. Para el resto se usa tu media general ({own.base} %).
        {own.ties > 0 && ` Sin contar ${own.ties === 1 ? 'un empate' : `${own.ties} empates`}.`}
        {own.outside > 0 && ` Además, ${games(own.outside)} contra mazos de fuera o sin identificar solo ${own.outside === 1 ? 'cuenta' : 'cuentan'} en la media.`}
      </p>
      {own.n < FEW_MATCHES && (
        <p className="flex items-start gap-1.5 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="mt-px size-3.5 shrink-0" /> Son pocas partidas: tómalo solo como orientación.
        </p>
      )}
      <div>
        <ShortList
          max={4}
          className="divide-y divide-line"
          rows={own.rivals.map((r) => {
            const n = r.record.w + r.record.l + r.record.t
            return (
              <li key={r.id} className="flex min-h-10 items-center gap-2.5 py-1">
                <DeckIcons icons={r.icons} size={26} label={r.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{r.name}</span>
                  <span className="num block text-[11px] text-muted">{r.share.toLocaleString('es-ES', { maximumFractionDigits: 1 })} % del metajuego</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="num block font-medium">{recordText(r.record)}</span>
                  <span className="num block text-[11px] text-muted">
                    {games(n)}
                    {n < MATCHUP_MIN && ' · pocas'}
                  </span>
                </span>
              </li>
            )
          })}
        />
      </div>
    </div>
  )
}
