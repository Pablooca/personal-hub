import { useMemo, useState } from 'react'
import { Button, Card, Field, Segmented, cx } from '../../../components/ui'
import { familyOf, versionTag } from '../../../lib/pokemon/family'
import { day2, type MetaFile, type MetaScope } from '../../../lib/pokemon/meta'
import { matchesOf } from '../../../lib/pokemon/stats'
import type { TcgDeck } from '../../../lib/types'
import { useData } from '../../../state/data'
import { Combobox, DeckIcons } from '../parts'
import { personal, pct, rec3Text } from './shared'

type Adjust = 'none' | 'version' | 'family'
const SHOWN = 12

/** Chance of reaching the Day 2 cut with one of my lists, weighted by the whole metagame. */
export function Day2Panel({ file, meta, deckId, onDeck }: { file: MetaFile; meta: MetaScope; deckId: string; onDeck: (id: string) => void }) {
  const { data, update } = useData()
  const [adjust, setAdjust] = useState<Adjust>('family')
  const [rounds, setRounds] = useState(8)
  const [need, setNeed] = useState(16)
  const [all, setAll] = useState(false)
  const deck = data.tcg_decks.find((d) => d.id === deckId) ?? null
  const archetype = deck ? meta.decks.find((d) => d.id === deck.archetype) ?? null : null
  const ms = useMemo(() => matchesOf(data.tournaments, data.tournament_rounds, data.pokemon_matches), [data.tournaments, data.tournament_rounds, data.pokemon_matches])

  const ids = useMemo(() => new Set(!deck || adjust === 'none' ? [] : adjust === 'version' ? [deck.id] : familyOf(data.tcg_decks, deck.id).map((d) => d.id)), [deck, adjust, data.tcg_decks])
  const mine = useMemo(() => personal(file, ms, ids), [file, ms, ids])
  const res = useMemo(() => (archetype ? day2(file, meta, archetype, mine.byRival, rounds, need) : null), [file, meta, archetype, mine, rounds, need])
  const pure = useMemo(() => (archetype && mine.byRival.size ? day2(file, meta, archetype, new Map(), rounds, need) : null), [file, meta, archetype, mine, rounds, need])

  return (
    <div className="space-y-4">
      <Card>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          <Field label="Mi lista">
            <DeckSelect decks={data.tcg_decks} value={deckId} onChange={onDeck} />
          </Field>
          <Field label="Rondas Day 1">
            <input type="number" className="field num w-20" min={4} max={12} value={rounds} onChange={(e) => setRounds(Math.max(4, Math.min(12, Number(e.target.value) || 8)))} />
          </Field>
          <Field label="Puntos para Day 2">
            <input type="number" className="field num w-20" min={3} max={36} value={need} onChange={(e) => setNeed(Math.max(1, Math.min(36, Number(e.target.value) || 16)))} />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted">Ajuste con mis partidas:</span>
          <Segmented<Adjust>
            value={adjust}
            onChange={setAdjust}
            options={[
              { value: 'none', label: 'Sin ajuste' },
              { value: 'version', label: 'Esta versión' },
              { value: 'family', label: 'Toda la familia' },
            ]}
          />
        </div>
        {deck && !archetype && (
          <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
            <p className="mb-2">Para simular necesito saber a qué arquetipo del meta corresponde «{deck.name}».</p>
            <Combobox label="Arquetipo" value="" onChange={(v) => v && void update('tcg_decks', deck.id, { archetype: v })} placeholder="Busca el arquetipo…" options={meta.decks.map((d) => ({ value: d.id, label: d.name, icon: <DeckIcons icons={d.icons} size={20} /> }))} />
          </div>
        )}
      </Card>

      {res && archetype && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Big label="Probabilidad de Day 2" value={pct(res.chance * 100)} strong />
            <Big label="Winrate esperado vs campo" value={pct(res.fieldWin)} />
            <Big label={`Conversión real de ${archetype.name}`} value={pct(archetype.conv)} hint={`media del campo ${pct(meta.conv)}`} />
            <Big label="Mis partidas usadas" value={String(mine.games)} hint={mine.games ? `BO1 ${rec3Text(mine.bo1)} · BO3 ${rec3Text(mine.bo3)}` : 'sin partidas registradas'} />
          </div>
          {pure && <p className="text-sm text-muted">Solo con los datos del meta sería un {pct(pure.chance * 100)}: tus partidas lo {res.chance >= pure.chance ? 'suben' : 'bajan'} {pct(Math.abs(res.chance - pure.chance) * 100)}.</p>}

          <Card title="Emparejamientos, de mejor a peor" bodyClass="p-0">
            <div className="grid grid-cols-[minmax(0,1fr)_3.6rem_4rem_4.4rem] items-center gap-x-2 border-b border-line px-4 py-2 text-right text-[11px] text-muted sm:grid-cols-[minmax(0,1fr)_4rem_7rem_5rem_5rem]">
              <span className="text-left">Rival</span>
              <span>Day 1</span>
              <span className="max-sm:hidden">V / E / D</span>
              <span>Esperado</span>
              <span>Impacto</span>
            </div>
            <ul className="divide-y divide-line">
              {(all ? res.rivals : res.rivals.slice(0, SHOWN)).map(({ deck: r, o, share, impact }) => {
                const exp = (o.win + o.tie / 3) * 100
                const rec = mine.byRival.get(r.id)
                return (
                  <li key={r.id} className="num grid grid-cols-[minmax(0,1fr)_3.6rem_4rem_4.4rem] items-center gap-x-2 px-4 py-1.5 text-right text-sm sm:grid-cols-[minmax(0,1fr)_4rem_7rem_5rem_5rem]">
                    <span className="flex min-w-0 items-center gap-2 text-left">
                      <DeckIcons icons={r.icons} size={24} />
                      <span className="min-w-0">
                        <span className="block truncate">{r.name}</span>
                        <span className="block text-[11px] text-faint">{rec ? `tú: ${rec3Text(rec)}${o.games - o.mine < 10 ? ' · pocos datos del meta' : ''}` : o.games < 10 ? 'pocos datos: se usa su media' : `${o.games} partidas en el meta`}</span>
                      </span>
                    </span>
                    <span>{pct(share, share < 1 ? 2 : 1)}</span>
                    <span className="text-xs text-muted max-sm:hidden">
                      {Math.round(o.win * 100)} / {Math.round(o.tie * 100)} / {Math.round(o.loss * 100)}
                    </span>
                    <span className={cx('font-semibold', exp >= 55 ? 'text-emerald-700 dark:text-emerald-400' : exp < 45 && 'text-rose-700 dark:text-rose-400')}>{pct(exp, 0)}</span>
                    <span className={cx(impact > 0.05 ? 'text-emerald-700 dark:text-emerald-400' : impact < -0.05 && 'text-rose-700 dark:text-rose-400')}>
                      {impact > 0 ? '+' : impact < 0 ? '−' : ''}
                      {Math.abs(impact).toLocaleString('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}
                    </span>
                  </li>
                )
              })}
            </ul>
            {res.rivals.length > SHOWN && (
              <div className="px-4 py-2">
                <Button size="sm" variant="ghost" onClick={() => setAll((x) => !x)}>
                  {all ? 'Ver menos' : `Ver los ${res.rivals.length} rivales`}
                </Button>
              </div>
            )}
          </Card>
          <p className="text-xs text-muted">
            Cada ronda se juega contra el campo esperado: la primera con el meta de Day 1 y la última con el de Day 2, porque en la burbuja te cruzas con lo que convierte. Cada emparejamiento sale de las partidas reales de {meta.events.length} torneos ({meta.players.toLocaleString('es-ES')} jugadores) con 10 partidas o más; con menos se usa la media del mazo. Tus partidas lo corrigen como si el meta valiera 12 partidas, y un BO1 cuenta la mitad que un BO3. Impacto: puntos de probabilidad de Day 2 que ganas o pierdes por ese emparejamiento frente a jugarlo a tu media.
          </p>
        </>
      )}
    </div>
  )
}

function Big({ label, value, hint, strong }: { label: string; value: string; hint?: string; strong?: boolean }) {
  return (
    <div className={cx('rounded-xl border p-3', strong ? 'border-accent/40 bg-accent/5' : 'border-line bg-surface')}>
      <div className="eyebrow">{label}</div>
      <div className={cx('num font-semibold', strong ? 'text-3xl' : 'text-xl')}>{value}</div>
      {hint && <div className="text-[11px] text-muted">{hint}</div>}
    </div>
  )
}

export function DeckSelect({ decks, value, onChange }: { decks: TcgDeck[]; value: string; onChange: (id: string) => void }) {
  return (
    <select className="field" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Elige una lista…</option>
      {decks.map((d) => (
        <option key={d.id} value={d.id}>
          {d.name}
          {d.version ? ` · ${versionTag(d)}` : ''}
        </option>
      ))}
    </select>
  )
}
