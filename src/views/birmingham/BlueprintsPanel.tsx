import { useState } from 'react'
import { Search } from 'lucide-react'
import { Button, Field, Modal, cx } from '../../components/ui'
import type { MetaDeck } from '../../lib/pokemon/meta'
import type { MatchupBlueprint, NewRow } from '../../lib/types'
import { useChanged, useSubmit } from '../../lib/useSubmit'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'
import { DeckIcons } from '../pokemon/parts'
import { useBirmingham } from './context'
import { pct, rec3Text } from './shared'

const TOP = 18

/** Gameplans per rival archetype: coin choice, turn 1/2 priorities, prize route and cards to respect. */
export function BlueprintsPanel() {
  const { data } = useData()
  const { meta, deckId, evaluate } = useBirmingham()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<MetaDeck | null>(null)
  const deck = data.tcg_decks.find((d) => d.id === deckId) ?? null
  const ev = deck ? evaluate(deck) : null
  const byArch = new Map(data.matchup_blueprints.map((b) => [b.archetype, b]))
  const term = q.trim().toLowerCase()
  const list = term ? meta.decks.filter((d) => d.name.toLowerCase().includes(term)).slice(0, 30) : [...new Map([...meta.decks.slice(0, TOP), ...meta.decks.filter((d) => byArch.has(d.id))].map((d) => [d.id, d])).values()]

  return (
    <div className="space-y-3">
      <label className="relative block max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
        <input className="field pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar cualquier arquetipo…" aria-label="Buscar arquetipo" />
      </label>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((d) => {
          const b = byArch.get(d.id)
          const rec = ev?.stats.byRival.get(d.id)
          const o = ev?.outcomes.get(d.id)
          const wr = o ? (o.win + o.tie / 3) * 100 : null
          return (
            <li key={d.id}>
              <button type="button" onClick={() => setOpen(d)} className={cx('card flex w-full items-start gap-2 p-3 text-left transition hover:border-line-strong', !b && 'opacity-80')}>
                <DeckIcons icons={d.icons} size={30} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-semibold">{d.name}</span>
                    <span className="num shrink-0 text-xs text-muted">{pct(d.p1)}</span>
                  </span>
                  {b ? (
                    <span className="mt-0.5 block truncate text-xs text-muted">
                      {b.dice ? `Moneda: ${b.dice === 'first' ? 'ir 1.º' : 'ir 2.º'}` : 'Moneda: —'} · Premios {b.prize_route || '—'}
                      {b.play_around ? ` · Cuidado: ${b.play_around}` : ''}
                    </span>
                  ) : (
                    <span className="mt-0.5 block text-xs text-faint">Sin ficha: pulsa para crearla</span>
                  )}
                  {(rec || wr !== null) && (
                    <span className="num mt-0.5 block text-[11px] text-faint">
                      {wr !== null && `esperado ${pct(wr, 0)}`}
                      {rec && ` · tú ${rec3Text(rec)}`}
                    </span>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {open && <BlueprintModal deck={open} current={byArch.get(open.id) ?? null} onClose={() => setOpen(null)} />}
    </div>
  )
}

function BlueprintModal({ deck, current, onClose }: { deck: MetaDeck; current: MatchupBlueprint | null; onClose: () => void }) {
  const { create, update, remove, savedMessage } = useData()
  const toast = useToast()
  const { busy, run, open: stillOpen } = useSubmit()
  const [f, setF] = useState<NewRow<'matchup_blueprints'>>(current ?? { archetype: deck.id, dice: '', turn1: '', turn2: '', prize_route: '', play_around: '', notes: '' })
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))
  const dirty = useChanged(f)
  async function save() {
    const row = { ...f, archetype: deck.id }
    const id = current ? ((await update('matchup_blueprints', current.id, row)) ? current.id : null) : ((await create('matchup_blueprints', row))?.id ?? null)
    if (!id) return
    toast('success', savedMessage(id, `Ficha de ${deck.name} guardada`))
    if (stillOpen()) onClose()
  }
  return (
    <Modal
      open
      onClose={onClose}
      dirty={dirty}
      title={
        <span className="flex items-center gap-2">
          <DeckIcons icons={deck.icons} size={26} /> Contra {deck.name}
        </span>
      }
      footer={
        <>
          {current && (
            <Button variant="ghost" className="mr-auto text-rose-600" onClick={() => (onClose(), void remove('matchup_blueprints', current.id))}>
              Borrar ficha
            </Button>
          )}
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" disabled={busy} onClick={() => void run(save)}>
            {busy ? 'Guardando…' : 'Guardar'}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Al ganar la moneda">
            <select className="field" value={f.dice} onChange={(e) => set('dice', e.target.value as MatchupBlueprint['dice'])}>
              <option value="">Sin decidir</option>
              <option value="first">Ir primero</option>
              <option value="second">Ir segundo</option>
            </select>
          </Field>
          <Field label="Ruta de premios">
            <input className="field" value={f.prize_route} maxLength={200} onChange={(e) => set('prize_route', e.target.value)} placeholder="2-2-2, 1-2-3…" list="prize-routes" />
            <datalist id="prize-routes">
              {['2-2-2', '1-2-3', '3-3', '1-1-2-2', '2-1-3', '1-1-1-1-2'].map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </Field>
        </div>
        <Field label="Prioridades turno 1">
          <textarea className="field min-h-16" value={f.turn1} maxLength={2000} onChange={(e) => set('turn1', e.target.value)} />
        </Field>
        <Field label="Prioridades turno 2">
          <textarea className="field min-h-16" value={f.turn2} maxLength={2000} onChange={(e) => set('turn2', e.target.value)} />
        </Field>
        <Field label="Cartas trampa a respetar (play around)">
          <textarea className="field min-h-14" value={f.play_around} maxLength={2000} onChange={(e) => set('play_around', e.target.value)} placeholder="Counter Catcher, Iono tardío, Budew…" />
        </Field>
        <Field label="Notas">
          <textarea className="field min-h-14" value={f.notes} maxLength={5000} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
