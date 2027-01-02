import { useMemo } from 'react'
import { Card } from '../../components/ui'
import { chancePath, owpText, runSummary, summaryStats, toMine, turningPoints } from '../../lib/pokemon/runSummary'
import { owpRuleOf } from '../../lib/pokemon/phases'
import type { Gate, SimConfig } from '../../lib/pokemon/simulate'
import { chances, simulateField } from '../../lib/pokemon/standings'
import { scored, shownResult } from '../../lib/pokemon/stats'
import { tiePct } from '../../lib/pokemon/tieRate'
import type { Tournament, TournamentRound } from '../../lib/types'
import { ARCHETYPE } from './data'
import { RESULT_STYLES } from './parts'

const pct = (v: number) => `${Math.round(v * 100)} %`

/** Once the tournament is over: how the run went and which rounds decided it. */
export function SummaryCard({ tournament: t, rounds, cfg, gates, winPct }: { tournament: Tournament; rounds: TournamentRound[]; cfg: SimConfig | null; gates: Gate[]; winPct: number }) {
  const swiss = useMemo(() => rounds.filter((r) => r.phase === 'swiss'), [rounds])
  const field = useMemo(() => (cfg ? simulateField(cfg, 150) : null), [cfg])
  const stats = useMemo(() => {
    const s = runSummary(rounds, gates, owpRuleOf(t))
    const list = summaryStats(s, t.game === 'tcg')
    // Records not noted: what those opponents most likely ended with.
    if (s.approx && cfg && field) {
      const { owp } = chances(cfg, field, toMine(swiss), { winRate: winPct / 100, ks: [8], topCutType: cfg.topCutType, draws: 2000 })
      if (owp !== null) list.push({ label: 'Op Win %', value: `≈ ${owpText(owp)}` })
    }
    return list
  }, [rounds, swiss, t.game, cfg, gates, field, winPct])
  const keys = useMemo(() => {
    // Only with every round noted in order: a gap would shift the rest.
    if (!cfg || !field || !swiss.length || swiss.some((r, i) => r.number !== i + 1)) return null
    const path = chancePath(cfg, field, swiss.map((r) => r.result), winPct / 100)
    // How it really ended, instead of an estimate. (A win that "lowers" the chances would only confuse: the rest of the tables did that.)
    const last = scored(swiss[swiss.length - 1].result)
    if (cfg.topCut && swiss.length >= cfg.rounds && (t.made_top_cut ? last !== 'loss' : last !== 'win')) path[path.length - 1] = t.made_top_cut ? 1 : 0
    return turningPoints(path)
  }, [cfg, field, swiss, winPct, t.made_top_cut])
  if (!stats.length && !keys?.length) return null
  const goal = cfg?.topCut ? `Top ${cfg.topCut}` : 'Top 8'
  return (
    <Card title="Resumen">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label}>
            <dt className="text-xs text-muted">{s.label}</dt>
            <dd className="num mt-0.5 text-lg font-semibold">{s.value}</dd>
          </div>
        ))}
      </dl>
      {!!keys?.length && (
        <div className="mt-4 border-t border-line pt-3">
          <div className="eyebrow mb-1">Rondas decisivas</div>
          <ul className="space-y-1 text-sm">
            {keys.map((k) => {
              const r = swiss[k.index]
              const rival = r.opponent_deck_name || ARCHETYPE.get(r.opponent_archetype)?.name || r.opponent_name
              return (
                <li key={k.index} className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="min-w-0">
                    <span className="num text-muted">R{r.number}</span> {RESULT_STYLES[shownResult(r)].label}
                    {rival && ` contra ${rival}`}
                  </span>
                  <span className="num font-semibold whitespace-nowrap">
                    {pct(k.from)} → {pct(k.to)}
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="mt-2 text-xs text-muted">Probabilidad estimada de {goal} antes y después de cada ronda, ganando el {winPct} % de las rondas{cfg?.tieRate ? ` que no acaban en empate (${tiePct(cfg.tieRate)})` : ''}.</p>
        </div>
      )}
    </Card>
  )
}
