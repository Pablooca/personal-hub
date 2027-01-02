import { useMemo, useState } from 'react'
import { ChevronRight, ImageDown, Pencil, Plus, Trash2, Trophy, Zap } from 'lucide-react'
import { Button, Card, Empty, Field, Modal, Segmented, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import { SESSIONS, applyFilters, dashboard, games, liveRecord, mullText, reasonLabel, recText, scoreOf, sessionLabel, tone, winRate, type Filters, type LogEntry, type Range, type Rec } from '../../lib/pokemon/quickLog'
import { addDaysKey } from '../../lib/studyPlan'
import type { MatchFormat, TcgDeck, Tournament, TournamentCategory } from '../../lib/types'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'
import { DeckStatsExport } from '../pokemon/DeckStatsExport'
import { uid } from '../../lib/format'
import { useChanged, useSubmit } from '../../lib/useSubmit'
import { DeckIcons, RESULT_STYLES } from '../pokemon/parts'
import { useBirmingham } from './context'
import { useLogEntries } from './logData'
import { deckLabel } from './ui'

const RANGES: { value: Range; label: string }[] = [
  { value: '7', label: '7 días' },
  { value: '30', label: '30 días' },
  { value: 'training', label: 'Entreno' },
  { value: 'all', label: 'Todo' },
]
/** Range as the picture's subtitle says it. */
const SCOPE: Record<Range, string> = { '7': 'últimos 7 días', '30': 'últimos 30 días', training: 'entreno', all: '' }
const TONE_CLS = {
  good: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  warn: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
  bad: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  none: 'text-muted',
} as const
const pctText = (v: number | null) => (v === null ? '—' : `${Math.round(v)} %`)

export type OpenLog = (o: { edit?: LogEntry; tournament?: Tournament }) => void

/** Preparation log: what to work on before Birmingham, the events in progress and every game, editable in one tap. */
export function LogPanel({ onLog }: { onLog: OpenLog }) {
  const { data } = useData()
  const { file, from, deckId: activeDeck } = useBirmingham()
  const toast = useToast()
  const [exporting, setExporting] = useState<{ deck: TcgDeck; only: Set<string>; scope: string } | null>(null)
  const all = useLogEntries(file)
  const today = toDateKey(new Date())
  const [f, setF] = useState<Filters>({ deck: '', session: '', range: 'training' })
  const [creating, setCreating] = useState(false)
  const [limit, setLimit] = useState(15)
  const shown = useMemo(() => applyFilters(all, f, today, from, (d, n) => addDaysKey(d, -n)), [all, f, today, from])
  const d = useMemo(() => dashboard(shown), [shown])
  const decks = data.tcg_decks.filter((x) => all.some((e) => e.deckId === x.id))

  /** Picture of one list with what the filters show: the filtered list, else the most played one. */
  function exportStats() {
    const count = new Map<string, number>()
    for (const e of shown) if (e.deckId) count.set(e.deckId, (count.get(e.deckId) ?? 0) + 1)
    const id = f.deck || (activeDeck && count.has(activeDeck) ? activeDeck : [...count].sort((a, b) => b[1] - a[1])[0]?.[0])
    const deck = data.tcg_decks.find((x) => x.id === id)
    if (!deck || !count.has(deck.id)) return toast('error', 'No hay partidas con una lista en estos filtros.')
    const scope = [SCOPE[f.range], f.session ? sessionLabel(f.session) : ''].filter(Boolean).join(' · ')
    // Every list's games within the period and session, so another list can be picked in the picture.
    const pool = applyFilters(all, { ...f, deck: '' }, today, from, (d, n) => addDaysKey(d, -n))
    setExporting({ deck, only: new Set(pool.map((e) => e.id)), scope })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" onClick={() => onLog({})}>
          <Zap className="size-4" /> Registro rápido
        </Button>
        <Button onClick={() => setCreating(true)}>
          <Trophy className="size-4" /> Nuevo torneo
        </Button>
        <Button onClick={exportStats} title="Imagen con los resultados de la lista, según los filtros de abajo">
          <ImageDown className="size-4" /> Exportar estadísticas
        </Button>
      </div>
      {exporting && <DeckStatsExport deck={exporting.deck} only={exporting.only} scope={exporting.scope} onClose={() => setExporting(null)} />}

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-2">
        <select className="field h-8 w-auto max-w-full min-w-0 py-0 text-xs pointer-coarse:h-11" aria-label="Filtrar por lista" value={f.deck} onChange={(e) => setF({ ...f, deck: e.target.value })}>
          <option value="">Todas las listas</option>
          {decks.map((x) => (
            <option key={x.id} value={x.id}>
              {deckLabel(x)}
            </option>
          ))}
        </select>
        <Segmented value={f.session || 'any'} onChange={(v) => setF({ ...f, session: v === 'any' ? '' : (v as Filters['session']) })} options={[{ value: 'any', label: 'Todas' }, ...SESSIONS]} />
        <Segmented value={f.range} onChange={(v) => setF({ ...f, range: v })} options={RANGES} />
      </div>

      {!shown.length ? (
        <Empty icon={<Zap className="size-5" />}>Sin partidas con estos filtros. Pulsa «Registro rápido» y apunta la primera en unos segundos.</Empty>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            <RecTile label="Winrate total" rec={d.all} strong />
            <RecTile label="BO1" rec={d.bo1} />
            <RecTile label="BO3" rec={d.bo3} />
            <div className="min-w-0 rounded-xl border border-line bg-surface p-3">
              <div className="eyebrow truncate">Empezando 1.º / 2.º</div>
              <div className="num text-2xl font-semibold tracking-tight">
                {pctText(winRate(d.first))} <span className="text-base text-muted">/</span> {pctText(winRate(d.second))}
              </div>
              <div className="mt-0.5 text-[11px] text-muted">
                {recText(d.first)} · {recText(d.second)}
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Card title="Matchups" bodyClass="p-0">
              <table className="w-full table-fixed text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-[11px] text-muted">
                    <th className="px-3 py-2 font-medium">Rival</th>
                    <th className="w-20 px-2 py-2 text-right font-medium">W-L-T</th>
                    <th className="w-16 px-2 py-2 text-right font-medium">%</th>
                    <th className="hidden w-40 px-3 py-2 font-medium sm:table-cell">Razón de derrota #1</th>
                  </tr>
                </thead>
                <tbody>
                  {d.matchups.map((m) => (
                    <tr key={m.rival || '?'} className="border-b border-line last:border-0">
                      <td className="px-3 py-1.5">
                        <span className="flex min-w-0 items-center gap-2">
                          <DeckIcons icons={m.icons} size={22} label={m.name} />
                          <span className="min-w-0">
                            <span className="block truncate">{m.name}</span>
                            <span className="block truncate text-[11px] text-muted">
                              {games(m.rec)} {games(m.rec) === 1 ? 'partida' : 'partidas'}
                              {m.top && <span className="sm:hidden"> · {reasonLabel(m.top.reason)}</span>}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="num px-2 py-1.5 text-right text-xs">{recText(m.rec)}</td>
                      <td className="px-2 py-1.5 text-right">
                        <span className={cx('num inline-block min-w-11 rounded-md px-1.5 py-0.5 text-xs font-semibold', TONE_CLS[tone(m.rate)])}>{pctText(m.rate)}</span>
                      </td>
                      <td className="hidden truncate px-3 py-1.5 text-xs text-muted sm:table-cell">{m.top ? `${reasonLabel(m.top.reason)} (${m.top.n})` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            <Card title={`Por qué pierdes · ${d.losses} ${d.losses === 1 ? 'derrota' : 'derrotas'}`}>
              {!d.reasons.length ? (
                <p className="text-sm text-muted">Marca el motivo al registrar una derrota (un toque) y aquí verás en qué trabajar.</p>
              ) : (
                <ul className="space-y-2.5">
                  {d.reasons.map((r) => (
                    <li key={r.reason}>
                      <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                        <span className="min-w-0 truncate">{reasonLabel(r.reason)}</span>
                        <span className="num shrink-0 text-xs text-muted">
                          <b className="text-fg">{Math.round(r.share)} %</b> · {r.n}
                        </span>
                      </div>
                      <span className="block h-2 overflow-hidden rounded-full bg-surface-2">
                        <span className="block h-full rounded-full bg-rose-500/70" style={{ width: `${r.share}%` }} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {d.losses > d.tagged && <p className="mt-3 text-[11px] text-muted">{d.losses - d.tagged} sin motivo. Una derrota puede tener varios, por eso pueden sumar más del 100 %.</p>}
            </Card>
          </div>
        </>
      )}

      <TournamentList entries={all} onLog={onLog} onCreate={() => setCreating(true)} />

      {shown.length > 0 && (
        <Card title={`Partidas · ${shown.length}`} bodyClass="p-0">
          <GameList entries={shown.slice(0, limit)} onEdit={(e) => onLog({ edit: e })} />
          {shown.length > limit && (
            <button type="button" onClick={() => setLimit(limit + 30)} className="min-h-10 w-full border-t border-line text-xs font-medium text-accent hover:bg-surface-2 pointer-coarse:min-h-11">
              Ver más ({shown.length - limit} restantes)
            </button>
          )}
        </Card>
      )}

      {creating && (
        <NewTournament
          onClose={() => setCreating(false)}
          onCreated={(t) => {
            setCreating(false)
            onLog({ tournament: t })
          }}
        />
      )}
    </div>
  )
}

function RecTile({ label, rec, strong }: { label: string; rec: Rec; strong?: boolean }) {
  const r = winRate(rec)
  const t = tone(r)
  return (
    <div className={cx('min-w-0 rounded-xl border p-3', strong ? 'border-accent/50 bg-accent/5' : 'border-line bg-surface')}>
      <div className="eyebrow truncate">{label}</div>
      <div className={cx('num text-2xl font-semibold tracking-tight', t === 'good' && 'text-emerald-600 dark:text-emerald-400', t === 'bad' && 'text-rose-600 dark:text-rose-400', t === 'warn' && 'text-amber-600 dark:text-amber-400')}>{pctText(r)}</div>
      <div className="mt-0.5 text-[11px] text-muted">
        {recText(rec)} · {games(rec)} {games(rec) === 1 ? 'partida' : 'partidas'}
      </div>
    </div>
  )
}

/** Compact rows; tap one to edit it, the bin deletes it (with undo). */
function GameList({ entries, onEdit, rounds }: { entries: LogEntry[]; onEdit: (e: LogEntry) => void; rounds?: boolean }) {
  const { remove } = useData()
  return (
    <ul className="divide-y divide-line">
      {entries.map((e) => (
        <li key={e.key} className="flex items-center gap-2 px-3 py-1.5">
          <button type="button" onClick={() => onEdit(e)} className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left pointer-coarse:min-h-11" aria-label={`Editar la partida contra ${e.rivalName || 'rival sin identificar'}`}>
            <span className="num w-9 shrink-0 text-[11px] text-muted">{rounds && e.round ? `R${e.round}` : `${e.date.slice(8)}/${e.date.slice(5, 7)}`}</span>
            <span className={cx('num w-9 shrink-0 rounded border px-1 py-0.5 text-center text-xs font-semibold', RESULT_STYLES[e.result].cls)}>{scoreOf(e.format, e.result, e.games) ?? RESULT_STYLES[e.result].short}</span>
            <DeckIcons icons={e.rivalIcons} size={22} label={e.rivalName} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm">{e.rivalName || 'Sin identificar'}</span>
              <span className="block truncate text-[11px] text-muted">
                {[e.first === null ? '' : e.first ? '1.º' : '2.º', !rounds && sessionLabel(e.session), e.reasons.map(reasonLabel).join(', '), mullText(e.mulls, e.oppMulls), e.lesson && `«${e.lesson}»`].filter(Boolean).join(' · ')}
              </span>
            </span>
            <Pencil className="size-3.5 shrink-0 text-faint" aria-hidden />
          </button>
          <Button variant="ghost" size="icon" aria-label="Eliminar partida" onClick={() => void remove(e.source === 'match' ? 'pokemon_matches' : 'tournament_rounds', e.id)}>
            <Trash2 className="size-3.5" />
          </Button>
        </li>
      ))}
    </ul>
  )
}

/** Events of the preparation: live record, rounds and what I learnt. */
function TournamentList({ entries, onLog, onCreate }: { entries: LogEntry[]; onLog: OpenLog; onCreate: () => void }) {
  const { data, update } = useData()
  const { from } = useBirmingham()
  const [open, setOpen] = useState<string | null>(null)
  const list = data.tournaments.filter((t) => t.game === 'tcg' && t.date >= from).sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
  return (
    <Card
      title="Torneos"
      action={
        <Button size="sm" variant="ghost" onClick={onCreate}>
          <Plus className="size-4" /> Nuevo
        </Button>
      }
      bodyClass="p-0"
    >
      {!list.length ? (
        <p className="p-4 text-sm text-muted">Crea el torneo una vez (nombre, fecha y lista) y cada ronda es un registro rápido.</p>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((t) => {
            const rs = entries.filter((e) => e.tournamentId === t.id).sort((a, b) => (a.round ?? 99) - (b.round ?? 99))
            const rec = liveRecord(rs)
            const lessons = rs.filter((e) => e.lesson)
            const isOpen = open === t.id
            return (
              <li key={t.id}>
                <div className="flex items-center gap-2 px-3 py-2">
                  <button type="button" onClick={() => setOpen(isOpen ? null : t.id)} aria-expanded={isOpen} className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left pointer-coarse:min-h-11">
                    <ChevronRight className={cx('size-4 shrink-0 text-muted transition', isOpen && 'rotate-90')} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{t.name}</span>
                      <span className="block truncate text-[11px] text-muted">
                        {t.date.slice(8)}/{t.date.slice(5, 7)} · {data.tcg_decks.find((x) => x.id === t.deck_id)?.name ?? 'Sin lista'} · {t.swiss_format.toUpperCase()}
                      </span>
                    </span>
                    <span className="num shrink-0 text-right">
                      <span className="block text-sm font-semibold">{recText(rec)}</span>
                      <span className="block text-[11px] text-muted">{pctText(rec.rate)}</span>
                    </span>
                  </button>
                  <Button size="sm" variant="primary" onClick={() => onLog({ tournament: t })} aria-label={`Añadir ronda a ${t.name}`}>
                    <Plus className="size-4" /> R{Math.max(0, ...data.tournament_rounds.filter((r) => r.tournament_id === t.id && r.phase === 'swiss').map((r) => r.number)) + 1}
                  </Button>
                </div>
                {isOpen && (
                  <div className="space-y-3 border-t border-line bg-surface-2/50 px-3 py-3">
                    {rs.length ? <GameList rounds entries={rs} onEdit={(e) => onLog({ edit: e })} /> : <p className="text-xs text-muted">Aún sin rondas.</p>}
                    {lessons.length > 0 && (
                      <div>
                        <span className="eyebrow">Aprendizajes</span>
                        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
                          {lessons.map((e) => (
                            <li key={e.key}>
                              {e.round ? <b className="num">R{e.round}: </b> : null}
                              {e.lesson}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <Field label="Notas del día">
                      <textarea
                        className="field min-h-16 text-sm"
                        defaultValue={t.notes}
                        maxLength={5000}
                        placeholder="Lo que te llevas de este torneo…"
                        onBlur={(e) => e.target.value !== t.notes && void update('tournaments', t.id, { notes: e.target.value })}
                      />
                    </Field>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

const CATEGORIES: { value: TournamentCategory; label: string }[] = [
  { value: 'league_challenge', label: 'League Challenge' },
  { value: 'league_cup', label: 'League Cup' },
  { value: 'online', label: 'Online' },
  { value: 'local', label: 'Local' },
  { value: 'regional', label: 'Regional' },
  { value: 'other', label: 'Otro' },
]

/** A tournament in three fields: name, date and list (plus kind and format, one tap each). */
function NewTournament({ onClose, onCreated }: { onClose: () => void; onCreated: (t: Tournament) => void }) {
  const { data, create, savedMessage } = useData()
  const toast = useToast()
  const { busy, run, open: stillOpen } = useSubmit()
  const { deckId } = useBirmingham()
  const [name, setName] = useState('')
  const [date, setDate] = useState(toDateKey(new Date()))
  const [deck, setDeck] = useState(deckId)
  const [category, setCategory] = useState<TournamentCategory>('league_challenge')
  const [format, setFormat] = useState<MatchFormat>('bo3')
  const label = CATEGORIES.find((c) => c.value === category)!.label
  const dirty = useChanged(name, date, deck, category, format)
  const save = () => run(write)
  async function write() {
    const id = uid()
    const row = {
      id, game: 'tcg' as const, name: (name.trim() || label).slice(0, 120), date, mode: category === 'online' ? ('online' as const) : ('in_person' as const), location: '', category, format: '',
      players: null, swiss_rounds: null, swiss_format: format, has_top_cut: false, top_cut_type: 'standard' as const, top_cut_size: null, top_cut_format: null, made_top_cut: false,
      deck_id: deck || null, team_id: null, status: 'in_progress' as const, placement_bracket: null, placement: null, cp: null, notes: '',
    }
    // Like the full form: optional columns are left to their defaults.
    const saved = await create('tournaments', row as Parameters<typeof create<'tournaments'>>[1])
    if (!saved) return
    toast('success', savedMessage(saved.id, 'Torneo creado'))
    if (stillOpen()) onCreated(saved)
  }
  return (
    <Modal
      open
      onClose={onClose}
      dirty={dirty}
      title="Nuevo torneo"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={busy} onClick={() => void save()}>
            {busy ? 'Guardando…' : 'Crear y registrar R1'}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="Nombre">
          <input className="field" value={name} maxLength={120} placeholder={label} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void save()} />
        </Field>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Tipo">
          {CATEGORIES.map((c) => (
            <button key={c.value} type="button" role="radio" aria-checked={category === c.value} onClick={() => setCategory(c.value)} className={cx('min-h-8 rounded-full border px-3 text-xs transition pointer-coarse:min-h-11', category === c.value ? 'border-accent bg-accent/10 font-semibold' : 'border-line text-muted hover:text-fg')}>
              {c.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha">
            <input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Formato">
            <Segmented value={format} onChange={setFormat} options={[{ value: 'bo1', label: 'BO1' }, { value: 'bo3', label: 'BO3' }]} />
          </Field>
        </div>
        <Field label="Mi lista">
          <select className="field" value={deck} onChange={(e) => setDeck(e.target.value)}>
            <option value="">Sin lista</option>
            {data.tcg_decks.map((x) => (
              <option key={x.id} value={x.id}>
                {deckLabel(x)}
              </option>
            ))}
          </select>
        </Field>
        <p className="text-[11px] text-muted">Rondas, Top Cut y jugadores se pueden completar luego en la pestaña Torneos.</p>
      </div>
    </Modal>
  )
}
