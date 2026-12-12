import { useMemo, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button, Card, Field, Segmented, cx } from '../../../components/ui'
import { toDateKey } from '../../../lib/dates'
import { familyOf, versionTag } from '../../../lib/pokemon/family'
import type { MetaFile, MetaScope, Record3 } from '../../../lib/pokemon/meta'
import { matchesOf } from '../../../lib/pokemon/stats'
import type { MatchFormat, NewRow } from '../../../lib/types'
import { useData } from '../../../state/data'
import { useToast } from '../../../state/toast'
import { Combobox, DeckIcons, RESULT_STYLES } from '../parts'
import { DeckSelect } from './Day2Panel'
import { defaultFormat, labsIdOf, rivalFields, rec3Text } from './shared'

type Result = 'win' | 'loss' | 'tie'
type View = 'version' | 'family'

/** Quick log of practice games (my exact list vs any archetype) and their stats. */
export function PracticePanel({ file, meta, deckId, onDeck }: { file: MetaFile; meta: MetaScope; deckId: string; onDeck: (id: string) => void }) {
  const { data, create, remove } = useData()
  const toast = useToast()
  const today = toDateKey(new Date())
  const [date, setDate] = useState(today)
  const [format, setFormat] = useState<MatchFormat>(defaultFormat(today))
  const [rival, setRival] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [notes, setNotes] = useState('')
  const [view, setView] = useState<View>('family')
  const deck = data.tcg_decks.find((d) => d.id === deckId) ?? null

  async function save() {
    const r = meta.decks.find((d) => d.id === rival)
    if (!deck) return toast('error', 'Elige tu lista.')
    if (!r) return toast('error', 'Elige el mazo rival.')
    if (!result) return toast('error', 'Marca el resultado.')
    const row: NewRow<'pokemon_matches'> = {
      game: 'tcg', date, format, result, games: [], won_dice: null, went_first: null, deck_id: deck.id, team_id: null, venue: 'Entreno · Road to Birmingham',
      opponent_name: '', ...rivalFields(r), opponent_pokemon: [], my_pokemon: [], teams: null, replays: [], notes: notes.trim(),
    }
    if (await create('pokemon_matches', row)) {
      toast('success', `${RESULT_STYLES[result].label} contra ${r.name} guardada`)
      setResult(null)
      setNotes('')
    }
  }

  const ids = useMemo(() => new Set(!deck ? [] : view === 'version' ? [deck.id] : familyOf(data.tcg_decks, deck.id).map((d) => d.id)), [deck, view, data.tcg_decks])
  const ms = useMemo(() => matchesOf(data.tournaments, data.tournament_rounds, data.pokemon_matches).filter((m) => m.t.game === 'tcg' && m.t.deck_id && ids.has(m.t.deck_id)), [data, ids])
  const rows = useMemo(() => {
    const by = new Map<string, { bo1: Record3; bo3: Record3 }>()
    for (const m of ms) {
      const id = labsIdOf(file, m.r) ?? 'other'
      const res = m.r.result === 'win' ? 'w' : m.r.result === 'loss' ? 'l' : m.r.result === 'tie' ? 't' : null
      if (!res) continue
      const x = by.get(id) ?? { bo1: { w: 0, t: 0, l: 0 }, bo3: { w: 0, t: 0, l: 0 } }
      x[m.format === 'bo1' ? 'bo1' : 'bo3'][res]++
      by.set(id, x)
    }
    const n = (r: Record3) => r.w + r.t + r.l
    return [...by].map(([id, x]) => ({ id, deck: meta.decks.find((d) => d.id === id), ...x, total: { w: x.bo1.w + x.bo3.w, t: x.bo1.t + x.bo3.t, l: x.bo1.l + x.bo3.l } })).sort((a, b) => n(b.total) - n(a.total))
  }, [ms, file, meta])
  const recent = data.pokemon_matches.filter((m) => m.game === 'tcg' && m.deck_id && ids.has(m.deck_id)).sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)).slice(0, 8)
  const total = rows.reduce((a, r) => ({ w: a.w + r.total.w, t: a.t + r.total.t, l: a.l + r.total.l }), { w: 0, t: 0, l: 0 })
  const rate = (r: Record3) => (r.w + r.t + r.l ? `${Math.round(((r.w + r.t / 3) / (r.w + r.t + r.l)) * 100)} %` : '—')

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <Card title="Apuntar partida">
        <div className="space-y-3">
          <Field label="Mi lista">
            <DeckSelect decks={data.tcg_decks} value={deckId} onChange={onDeck} />
          </Field>
          <Field label="Mazo rival">
            <Combobox label="Mazo rival" value={rival} onChange={setRival} placeholder="Busca entre todo el meta…" options={meta.decks.map((d) => ({ value: d.id, label: d.name, icon: <DeckIcons icons={d.icons} size={20} /> }))} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Fecha">
              <input
                type="date"
                className="field"
                value={date}
                max={today}
                onChange={(e) => {
                  setDate(e.target.value)
                  if (e.target.value) setFormat(defaultFormat(e.target.value))
                }}
              />
            </Field>
            <Field label="Formato">
              <Segmented<MatchFormat> value={format} onChange={setFormat} options={[{ value: 'bo1', label: 'BO1' }, { value: 'bo3', label: 'BO3' }]} />
            </Field>
          </div>
          <div role="radiogroup" aria-label="Resultado" className="grid grid-cols-3 gap-2">
            {(['win', 'tie', 'loss'] as const).map((r) => (
              <button key={r} type="button" role="radio" aria-checked={result === r} onClick={() => setResult(r)} className={cx('min-h-11 rounded-lg border text-sm font-semibold transition', result === r ? RESULT_STYLES[r].cls : 'border-line bg-surface-2 text-muted hover:text-fg')}>
                {RESULT_STYLES[r].label}
              </button>
            ))}
          </div>
          <Field label="Notas">
            <textarea className="field min-h-16" value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} placeholder="Qué decidió la partida, mano inicial, errores…" />
          </Field>
          <Button variant="primary" className="w-full" onClick={() => void save()}>
            Guardar partida
          </Button>
          <p className="text-[11px] text-muted">De lunes a viernes sale BO1 y el fin de semana BO3; cámbialo si juegas un top cut online.</p>
        </div>
      </Card>

      <div className="min-w-0 space-y-4">
        <Card
          title={deck ? `${deck.name}${deck.version ? ` · ${versionTag(deck)}` : ''}` : 'Estadísticas'}
          action={
            <Segmented<View>
              value={view}
              onChange={setView}
              options={[
                { value: 'version', label: 'Esta versión' },
                { value: 'family', label: 'Familia' },
              ]}
            />
          }
          bodyClass="p-0"
        >
          {!rows.length ? (
            <p className="p-4 text-sm text-muted">{deck ? 'Aún no hay partidas con esta lista.' : 'Elige una lista.'}</p>
          ) : (
            <>
              <div className="num grid grid-cols-[minmax(0,1fr)_2.8rem_2.8rem_2.8rem] sm:grid-cols-[minmax(0,1fr)_4.5rem_4.5rem_3.5rem] gap-x-2 border-b border-line px-4 py-2 text-right text-[11px] text-muted">
                <span className="text-left">Rival · total {rec3Text(total)}</span>
                <span>BO1</span>
                <span>BO3</span>
                <span>Win %</span>
              </div>
              <ul className="divide-y divide-line">
                {rows.map((r) => (
                  <li key={r.id} className="num grid grid-cols-[minmax(0,1fr)_2.8rem_2.8rem_2.8rem] sm:grid-cols-[minmax(0,1fr)_4.5rem_4.5rem_3.5rem] items-center gap-x-2 px-4 py-1.5 text-right text-sm">
                    <span className="flex min-w-0 items-center gap-2 text-left">
                      {r.deck && <span className="max-sm:hidden"><DeckIcons icons={r.deck.icons} size={22} /></span>}
                      <span className="truncate">{r.deck?.name ?? 'Otros / sin clasificar'}</span>
                    </span>
                    <span className="text-muted">{r.bo1.w + r.bo1.t + r.bo1.l ? rec3Text(r.bo1) : '—'}</span>
                    <span className="text-muted">{r.bo3.w + r.bo3.t + r.bo3.l ? rec3Text(r.bo3) : '—'}</span>
                    <span className="font-semibold">{rate(r.total)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
        {recent.length > 0 && (
          <Card title="Últimas partidas" bodyClass="p-0">
            <ul className="divide-y divide-line">
              {recent.map((m) => (
                <li key={m.id} className="flex items-center gap-2 px-4 py-1.5 text-sm">
                  <span className={cx('grid size-7 shrink-0 place-items-center rounded-lg border text-xs font-bold', RESULT_STYLES[m.result].cls)}>{RESULT_STYLES[m.result].short}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{meta.decks.find((d) => d.id === labsIdOf(file, m))?.name ?? (m.opponent_deck_name || 'Rival')}</span>
                    <span className="block truncate text-[11px] text-faint">
                      {m.date} · {m.format.toUpperCase()}
                      {m.notes ? ` · ${m.notes}` : ''}
                    </span>
                  </span>
                  <button type="button" aria-label="Borrar partida" className="grid size-8 place-items-center rounded-lg text-faint hover:text-rose-600" onClick={() => void remove('pokemon_matches', m.id)}>
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  )
}
