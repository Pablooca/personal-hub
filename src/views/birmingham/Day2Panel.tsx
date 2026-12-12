import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button, Card, Segmented, cx } from '../../components/ui'
import { light } from '../../lib/pokemon/training'
import { useData } from '../../state/data'
import { DeckIcons } from '../pokemon/parts'
import { useBirmingham } from './context'
import { pct } from './shared'
import { ArchetypePicker, DeckSelect, Kpi, Light } from './ui'

/** Monte Carlo of 10 000 Swiss tournaments for one of my lists, with an editable Birmingham projection. */
export function Day2Panel() {
  const { data } = useData()
  const { deckId, setDeckId, evaluate, rounds, need, setStructure, meta, pinned, setPinned, shares, real } = useBirmingham()
  const structures = [
    { rounds: real.rounds, need: real.need, label: `Real: ${real.rounds} rondas · ${real.need} pts` },
    ...(real.rounds === 9 ? [] : [{ rounds: 9, need: 19, label: '9 rondas · 19 pts' }]),
  ]
  const deck = data.tcg_decks.find((d) => d.id === deckId) ?? null
  const ev = deck ? evaluate(deck) : null
  const [adding, setAdding] = useState('')
  const top = meta.decks.slice(0, 8).map((d) => d.id)
  const sliders = [...new Set([...top, ...pinned.keys()])]

  const pin = (id: string, v: number | null) => {
    const next = new Map(pinned)
    if (v === null) next.delete(id)
    else next.set(id, v)
    setPinned(next)
  }

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-56 flex-1">
            <span className="label">Mi lista</span>
            <DeckSelect decks={data.tcg_decks} value={deckId} onChange={setDeckId} />
          </label>
          <div>
            <span className="label">Estructura</span>
            <Segmented<string> value={`${rounds}|${need}`} onChange={(v) => setStructure(Number(v.split('|')[0]), Number(v.split('|')[1]))} options={structures.map((s) => ({ value: `${s.rounds}|${s.need}`, label: s.label }))} />
          </div>
        </div>
      </Card>

      {ev && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi strong label={`Day 2 (${need}+ puntos)`} value={pct(ev.mc.day2 * 100)} hint={<Light value={light(ev.mc.day2 * 100, meta.conv)} />} />
            <Kpi label={`Day 2 cómodo (${need + 3}+)`} value={pct(ev.mc.comfy * 100)} hint={rounds === 9 ? '7-1-1 o mejor' : '6-1-1 o mejor'} />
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
              <p className="mt-2 text-[11px] text-muted">En verde, los que pasan a Day 2. {ev.mc.sims.toLocaleString('es-ES')} torneos simulados.</p>
            </Card>

            <Card
              title="Proyección Birmingham"
              action={
                pinned.size > 0 && (
                  <Button size="sm" variant="ghost" onClick={() => setPinned(new Map())}>
                    <RotateCcw className="size-3.5" /> Meta real
                  </Button>
                )
              }
            >
              <p className="mb-2 text-xs text-muted">Ajusta el uso que esperas de cada rival; el resto del meta se reparte en proporción.</p>
              <ul className="space-y-1.5">
                {sliders.map((id) => {
                  const d = meta.decks.find((x) => x.id === id)
                  if (!d) return null
                  const v = pinned.get(id) ?? d.p1
                  return (
                    <li key={id} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_3.2rem_1.2rem] items-center gap-2 text-sm">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <DeckIcons icons={d.icons} size={18} />
                        <span className="truncate">{d.name}</span>
                      </span>
                      <input type="range" min={0} max={35} step={0.5} value={v} aria-label={`Uso esperado de ${d.name}`} onChange={(e) => pin(id, Number(e.target.value))} className="accent-[var(--module)]" />
                      <span className={cx('num text-right text-xs', pinned.has(id) && 'font-semibold text-accent')}>{pct(shares.get(id) ?? v)}</span>
                      {pinned.has(id) ? (
                        <button type="button" aria-label={`Quitar ajuste de ${d.name}`} className="text-faint hover:text-fg" onClick={() => pin(id, null)}>
                          ×
                        </button>
                      ) : (
                        <span />
                      )}
                    </li>
                  )
                })}
              </ul>
              <div className="mt-3">
                <ArchetypePicker
                  decks={meta.decks.filter((d) => !sliders.includes(d.id))}
                  value={adding}
                  label="Añadir rival"
                  placeholder="Añadir otro arquetipo…"
                  onChange={(id) => {
                    if (!id) return
                    pin(id, meta.decks.find((d) => d.id === id)!.p1)
                    setAdding('')
                  }}
                />
              </div>
            </Card>
          </div>
          <p className="text-xs text-muted">
            Cada torneo simulado juega {rounds} rondas. El rival de cada ronda se sortea con el campo esperado en esa ronda (la primera con el meta de Day 1 y la última con el de Day 2, porque en la burbuja te cruzas con lo que convierte) y el resultado con el emparejamiento real de Limitless, corregido con tus partidas. La volatilidad es la desviación típica de tus winrates por emparejamiento, ponderada por su uso.
          </p>
        </>
      )}
    </div>
  )
}
