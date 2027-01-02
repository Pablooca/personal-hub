import { useMemo, useState } from 'react'
import { Plus, Trash2, Wand2 } from 'lucide-react'
import { Button, Field, Modal, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import { uid } from '../../lib/format'
import { CATEGORY_LABELS, MIN_PLAYERS, PLACEMENT_BRACKETS, bracketLabel, bracketOf, bracketRange, cpForPlacement, eventKind, structureFor } from '../../lib/pokemon/structure'
import { cleanPhases, ruleText, structuresOf, structureText, totalRounds } from '../../lib/pokemon/phases'
import { TOURNAMENT_CATEGORIES, TOURNAMENT_STATUSES, type MatchFormat, type PokemonGame, type SwissPhase, type Tournament, type TournamentCategory } from '../../lib/types'
import { useChanged, useSubmit } from '../../lib/useSubmit'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'
import { META } from './data'
import { Choice } from './parts'
import { STATUS_LABELS } from './Tournaments'

export const CUT_SIZES = [2, 4, 6, 8, 16, 32, 64]
const CHAMPIONSHIP = new Set<TournamentCategory>(['league_challenge', 'league_cup', 'regional', 'special', 'international', 'worlds'])
const num = (s: string) => (s.trim() === '' || !Number.isFinite(Number(s)) ? null : Math.max(0, Math.floor(Number(s))))

/** The explicit BO1/BO3 question for the top cut. Never pre-answered. */
export function TopCutFormatQuestion({ value, onChange, swiss, category, invalid }: { value: MatchFormat | null; onChange: (v: MatchFormat) => void; swiss: MatchFormat; category: TournamentCategory; invalid?: boolean }) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium">
        ¿A qué formato se juega el Top Cut? <span className="text-rose-700 dark:text-rose-400">*</span>
      </p>
      <Choice<MatchFormat>
        label="Formato del Top Cut"
        value={value}
        onChange={onChange}
        invalid={invalid}
        options={[
          { value: 'bo1', label: 'BO1', hint: 'Una partida' },
          { value: 'bo3', label: 'BO3', hint: 'Al mejor de tres' },
        ]}
      />
      <p className="mt-2 text-xs text-muted">
        {CHAMPIONSHIP.has(category)
          ? 'El reglamento de Play! Pokémon exige BO3 en la fase eliminatoria de los eventos oficiales.'
          : swiss === 'bo1'
            ? 'Lo habitual online: suizas a BO1 y Top Cut a BO3. Confírmalo con la organización.'
            : 'Confírmalo con la organización antes de empezar.'}
      </p>
    </div>
  )
}

/** A phase as typed in the form (numbers as text). */
interface PhaseDraft {
  rounds: string
  format: MatchFormat
  points: string
  top: string
  max: string
  /** Players that really went on: noted during the event, only carried along here. */
  advanced?: number | null
}
const str = (n: number | null | undefined) => (n == null ? '' : String(n))
const toDraft = (p: SwissPhase): PhaseDraft => ({ rounds: String(p.rounds), format: p.format, points: str(p.advance?.points), top: str(p.advance?.top), max: str(p.advance?.max), advanced: p.advanced })
const fromDrafts = (list: PhaseDraft[]): SwissPhase[] =>
  cleanPhases(list.map((d) => ({ rounds: num(d.rounds) ?? 0, format: d.format, advance: { points: num(d.points), top: num(d.top), max: num(d.max) }, advanced: d.advanced })))

/** Multi-phase Swiss: rounds, format and who advances, phase by phase. */
function PhasesEditor({ value, onChange, hasCut }: { value: PhaseDraft[]; onChange: (v: PhaseDraft[]) => void; hasCut: boolean }) {
  const set = (i: number, patch: Partial<PhaseDraft>) => onChange(value.map((p, j) => (j === i ? { ...p, ...patch } : p)))
  return (
    <div className="space-y-3">
      {value.map((p, i) => {
        const last = i === value.length - 1
        const rule = fromDrafts([{ ...p, rounds: '1' }])[0]?.advance
        return (
          <div key={i} className="space-y-3 rounded-lg border border-line p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">Fase suiza {i + 1}</span>
              {value.length > 2 && (
                <Button type="button" size="icon" variant="ghost" aria-label={`Quitar la fase ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                  <Trash2 className="size-3.5" />
                </Button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Rondas">
                <input className="field num" inputMode="numeric" value={p.rounds} onChange={(e) => set(i, { rounds: e.target.value })} placeholder="8" />
              </Field>
              <div>
                <span className="label">Formato</span>
                <Choice<MatchFormat> label={`Formato de la fase ${i + 1}`} value={p.format} onChange={(v) => set(i, { format: v })} options={[{ value: 'bo1', label: 'BO1' }, { value: 'bo3', label: 'BO3' }]} />
              </div>
            </div>
            {(!last || hasCut) && (
              <>
                <p className="text-xs font-medium text-muted">{last ? 'Pasan al Top Cut' : `Pasan a la fase ${i + 2}`}</p>
                <div className="grid grid-cols-3 gap-3">
                  <Field label="Puntos ≥">
                    <input className="field num" inputMode="numeric" value={p.points} onChange={(e) => set(i, { points: e.target.value })} placeholder="16" />
                  </Field>
                  <Field label="Máximo">
                    <input className="field num" inputMode="numeric" value={p.max} onChange={(e) => set(i, { max: e.target.value })} placeholder="—" />
                  </Field>
                  <Field label="O el top">
                    <input className="field num" inputMode="numeric" value={p.top} onChange={(e) => set(i, { top: e.target.value })} placeholder="8" />
                  </Field>
                </div>
                <p className="text-xs text-muted">{rule ? `Pasan quienes tengan ${ruleText(rule)}.` : 'Sin regla: indica los puntos, el top o ambos («lo que sea mayor»).'}</p>
              </>
            )}
          </div>
        )
      })}
      {value.length < 5 && (
        <Button type="button" size="sm" onClick={() => onChange([...value, { rounds: '', format: value[value.length - 1]?.format ?? 'bo1', points: '', top: '', max: '' }])}>
          <Plus className="size-3.5" /> Añadir fase
        </Button>
      )}
    </div>
  )
}

/** Bracket reached + optional exact position, kept consistent with each other. */
export function PlacementFields({ bracket, position, onChange }: { bracket: number | null; position: string; onChange: (bracket: number | null, position: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Puesto final">
        <select
          className="field"
          value={bracket ?? ''}
          onChange={(e) => {
            const b = e.target.value ? Number(e.target.value) : null
            const n = num(position)
            const fits = b !== null && n !== null && n >= bracketRange(b)[0] && n <= b
            onChange(b, fits ? position : '')
          }}
        >
          <option value="">Sin indicar</option>
          {PLACEMENT_BRACKETS.map((b) => (
            <option key={b} value={b}>
              {bracketLabel(b)}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Posición exacta">
        <input
          className="field num"
          inputMode="numeric"
          value={position}
          placeholder={bracket && bracket > 2 ? `${bracketRange(bracket)[0]}–${bracket}` : '—'}
          onChange={(e) => {
            const n = num(e.target.value)
            onChange(n ? bracketOf(n) : bracket, e.target.value)
          }}
        />
      </Field>
    </div>
  )
}

export function TournamentForm({ tournament, defaultGame, onClose, onCreated }: { tournament: Tournament | null; defaultGame: PokemonGame; onClose: () => void; onCreated?: (id: string) => void }) {
  const { data, create, update, savedMessage } = useData()
  const toast = useToast()
  const { busy, run, open: stillOpen } = useSubmit()
  const [f, setF] = useState(() => ({
    game: tournament?.game ?? defaultGame,
    name: tournament?.name ?? '',
    date: tournament?.date ?? toDateKey(new Date()),
    mode: tournament?.mode ?? ('in_person' as Tournament['mode']),
    location: tournament?.location ?? '',
    category: tournament?.category ?? ('league_cup' as TournamentCategory),
    format: tournament?.format ?? (defaultGame === 'tcg' ? META.format : 'Regulación M-C'),
    players: tournament?.players?.toString() ?? '',
    late: tournament?.late_players ? String(tournament.late_players) : '',
    late2: tournament?.late_players_r2 ? String(tournament.late_players_r2) : '',
    bye1: tournament?.late_byes ? String(tournament.late_byes) : '',
    bye2: tournament?.late_byes_r2 ? String(tournament.late_byes_r2) : '',
    swiss_rounds: tournament?.swiss_rounds?.toString() ?? '',
    swiss_format: tournament?.swiss_format ?? ('bo3' as MatchFormat),
    phases: (tournament?.swiss_phases ?? []).length > 1 ? tournament!.swiss_phases.map(toDraft) : ([] as PhaseDraft[]),
    has_top_cut: tournament?.has_top_cut ?? false,
    top_cut_type: tournament?.top_cut_type ?? ('standard' as Tournament['top_cut_type']),
    top_cut_size: tournament?.top_cut_size?.toString() ?? '8',
    top_cut_format: tournament?.top_cut_format ?? (null as MatchFormat | null),
    final_format: tournament?.final_format ?? (null as MatchFormat | null),
    deck_id: tournament?.deck_id ?? '',
    team_id: tournament?.team_id ?? '',
    status: tournament?.status ?? ('planned' as Tournament['status']),
    placement: tournament?.placement?.toString() ?? '',
    bracket: tournament?.placement_bracket ?? (tournament?.placement ? bracketOf(tournament.placement) : null),
    cp: tournament?.cp?.toString() ?? '',
    notes: tournament?.notes ?? '',
  }))
  const dirty = useChanged(f)
  const [tried, setTried] = useState(false)
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))

  const players = num(f.players)
  const official = players && players >= MIN_PLAYERS ? structureFor(f.game, eventKind(f.category, f.mode), players) : null
  const late1 = num(f.late) ?? 0
  const late2 = num(f.late2) ?? 0
  const bye1 = num(f.bye1) ?? 0
  const bye2 = num(f.bye2) ?? 0
  const late = late1 + late2 + bye1 + bye2
  const cpRange = cpForPlacement(f.category, f.bracket, num(f.placement) || null, players ? players + late : null)
  const suggestedCp = cpRange && cpRange.min === cpRange.max ? cpRange.min : null
  const needsFormat = f.has_top_cut && !f.top_cut_format
  const multi = f.phases.length > 1
  const phases = multi ? fromDrafts(f.phases) : []
  const badPhases = multi && phases.length < 2

  function setMulti(on: boolean) {
    if (on === multi) return
    if (!on) return setF((x) => ({ ...x, phases: [], swiss_rounds: String(totalRounds(phases) || x.swiss_rounds), swiss_format: x.phases[0]?.format ?? x.swiss_format }))
    const total = num(f.swiss_rounds)
    const first = total && total > 3 ? Math.ceil(total * 0.7) : null
    setF((x) => ({
      ...x,
      phases: [
        { rounds: str(first), format: x.swiss_format, points: '', top: '', max: '' },
        { rounds: first && total ? String(total - first) : '', format: x.swiss_format, points: '', top: '', max: '' },
      ],
    }))
  }

  function setMode(mode: Tournament['mode']) {
    setF((x) => ({
      ...x,
      mode,
      category: mode === 'online' ? 'online' : x.category === 'online' ? 'league_cup' : x.category,
      swiss_format: tournament ? x.swiss_format : mode === 'online' ? 'bo1' : 'bo3',
    }))
  }
  const structures = useMemo(() => structuresOf(data.tournaments, f.game, tournament?.id).slice(0, 12), [data.tournaments, f.game, tournament?.id])
  function applyStructure(id: string) {
    const s = structures.find((x) => x.id === id)
    if (!s) return
    setF((x) => ({
      ...x,
      swiss_rounds: String(s.swiss_rounds),
      swiss_format: s.swiss_format,
      phases: s.swiss_phases.length > 1 ? s.swiss_phases.map((p) => ({ ...toDraft(p), advanced: null })) : [],
      has_top_cut: s.has_top_cut,
      top_cut_type: s.top_cut_type,
      top_cut_size: s.top_cut_size ? String(s.top_cut_size) : x.top_cut_size,
      top_cut_format: s.has_top_cut ? s.top_cut_format : x.top_cut_format,
      final_format: s.has_top_cut ? (s.final_format ?? null) : x.final_format,
    }))
    toast('success', 'Estructura copiada')
  }
  function applyOfficial() {
    if (!official) return
    setF((x) => ({
      ...x,
      swiss_rounds: String(official.swiss),
      phases: official.phase
        ? [
            { rounds: String(official.phase.rounds), format: x.phases[0]?.format ?? x.swiss_format, points: String(official.phase.threshold), top: '', max: '' },
            { rounds: String(official.swiss - official.phase.rounds), format: x.phases[1]?.format ?? x.swiss_format, points: '', top: '', max: '' },
          ]
        : [],
      has_top_cut: official.topCut > 0,
      top_cut_size: official.topCut ? String(official.topCut) : x.top_cut_size,
      top_cut_type: official.topCutType,
    }))
  }

  const save = () => run(write)
  async function write() {
    setTried(true)
    if (!f.name.trim()) return toast('error', 'Ponle un nombre al torneo.')
    if (needsFormat) return toast('error', 'Indica si el Top Cut se juega a BO1 o a BO3.')
    if (badPhases) return toast('error', 'Indica las rondas de cada fase suiza.')
    const row = {
      game: f.game,
      name: f.name.trim(),
      date: f.date,
      mode: f.mode,
      location: f.mode === 'in_person' ? f.location.trim() : '',
      category: f.category,
      format: f.format.trim(),
      players: players && players >= 2 ? players : null,
      // Only sent when it matters, so tournaments still save before the column exists.
      ...(late1 || tournament?.late_players ? { late_players: late1 } : {}),
      ...(late2 || tournament?.late_players_r2 ? { late_players_r2: late2 } : {}),
      ...(bye1 || tournament?.late_byes ? { late_byes: bye1 } : {}),
      ...(bye2 || tournament?.late_byes_r2 ? { late_byes_r2: bye2 } : {}),
      swiss_rounds: multi ? totalRounds(phases) : num(f.swiss_rounds) || null,
      swiss_format: multi ? phases[0].format : f.swiss_format,
      // Only sent when it matters, so tournaments still save before the column exists.
      ...(multi || (tournament?.swiss_phases ?? []).length ? { swiss_phases: phases } : {}),
      has_top_cut: f.has_top_cut,
      top_cut_type: f.top_cut_type,
      top_cut_size: f.has_top_cut ? num(f.top_cut_size) : null,
      top_cut_format: f.has_top_cut ? f.top_cut_format : null,
      final_format: f.has_top_cut && f.final_format && f.final_format !== f.top_cut_format ? f.final_format : null,
      made_top_cut: f.has_top_cut ? (tournament?.made_top_cut ?? false) : false,
      deck_id: f.game === 'tcg' && f.deck_id ? f.deck_id : null,
      team_id: f.game === 'vgc' && f.team_id ? f.team_id : null,
      status: f.status,
      placement_bracket: f.bracket,
      placement: num(f.placement) || null,
      cp: num(f.cp),
      notes: f.notes,
    }
    const id = tournament?.id ?? uid()
    if (tournament) {
      if (!(await update('tournaments', id, row))) return
    } else {
      const saved = await create('tournaments', { ...row, id } as typeof row & { id: string; swiss_phases: SwissPhase[]; late_players: number; late_players_r2: number; round_drops: (number | null)[] })
      if (!saved) return
    }
    toast('success', savedMessage(id, tournament ? 'Torneo actualizado' : 'Torneo creado'))
    if (!stillOpen()) return
    onClose()
    if (!tournament) onCreated?.(id)
  }

  return (
    <Modal
      open
      full
      onClose={onClose}
      dirty={dirty}
      title={`${tournament ? 'Editar torneo' : 'Nuevo torneo'} · ${f.game.toUpperCase()}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={busy} onClick={() => void save()}>
            {busy ? 'Guardando…' : 'Guardar'}
          </Button>
        </>
      }
    >
      <form
        className="mx-auto grid max-w-5xl grid-cols-1 gap-6 lg:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        <div className="space-y-4">
          <div>
            <span className="label">Modalidad</span>
            <Choice<Tournament['mode']> label="Modalidad" value={f.mode} onChange={setMode} options={[{ value: 'in_person', label: 'Presencial' }, { value: 'online', label: 'Online' }]} />
          </div>
          <Field label="Nombre">
            <input className={cx('field', tried && !f.name.trim() && 'border-rose-500')} value={f.name} maxLength={160} onChange={(e) => set('name', e.target.value)} placeholder="League Cup Sevilla, Limitless Weekly…" />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Fecha">
              <input type="date" className="field num" value={f.date} onChange={(e) => e.target.value && set('date', e.target.value)} />
            </Field>
            <Field label="Categoría">
              <select className="field" value={f.category} onChange={(e) => set('category', e.target.value as TournamentCategory)}>
                {TOURNAMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </Field>
            {f.mode === 'in_person' && (
              <Field label="Lugar">
                <input className="field" value={f.location} maxLength={120} onChange={(e) => set('location', e.target.value)} placeholder="Tienda o ciudad" />
              </Field>
            )}
            <Field label={f.game === 'tcg' ? 'Formato' : 'Regulación'}>
              <input className="field" value={f.format} maxLength={60} onChange={(e) => set('format', e.target.value)} />
            </Field>
            <Field label={f.game === 'tcg' ? 'Mi mazo' : 'Mi equipo'}>
              {f.game === 'tcg' ? (
                <select className="field" value={f.deck_id} onChange={(e) => set('deck_id', e.target.value)}>
                  <option value="">Sin elegir</option>
                  {data.tcg_decks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              ) : (
                <select className="field" value={f.team_id} onChange={(e) => set('team_id', e.target.value)}>
                  <option value="">Sin elegir</option>
                  {data.vgc_teams.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Estado">
              <select className="field" value={f.status} onChange={(e) => set('status', e.target.value as Tournament['status'])}>
                {TOURNAMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s].label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <PlacementFields bracket={f.bracket} position={f.placement} onChange={(bracket, placement) => setF((x) => ({ ...x, bracket, placement }))} />
          <Field label="CP obtenidos">
            <input className="field num" inputMode="numeric" value={f.cp} onChange={(e) => set('cp', e.target.value)} placeholder="—" />
          </Field>
          {cpRange && cpRange.min !== cpRange.max && (
            <p className="text-xs text-muted">
              Ese puesto abarca entre {cpRange.min} y {cpRange.max} CP: indica la posición exacta para saber cuántos son.
            </p>
          )}
          {suggestedCp !== null && String(suggestedCp) !== f.cp.trim() && (
            <button type="button" className="text-left text-xs font-medium text-accent hover:underline pointer-coarse:min-h-11" onClick={() => set('cp', String(suggestedCp))}>
              Según la tabla de la temporada 2027: {suggestedCp} CP. Aplicar
            </button>
          )}
          <Field label="Notas">
            <textarea className="field min-h-20" value={f.notes} maxLength={5000} onChange={(e) => set('notes', e.target.value)} />
          </Field>
        </div>

        <div className="space-y-4 lg:border-l lg:border-line lg:pl-6">
          {structures.length > 0 && (
            <Field label="Copiar la estructura de otro torneo">
              <select className="field" value="" onChange={(e) => applyStructure(e.target.value)}>
                <option value="">Elegir…</option>
                {structures.map((s) => (
                  <option key={s.id} value={s.id}>
                    {structureText(s)} — {s.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Inscritos">
              <input className="field num" inputMode="numeric" value={f.players} onChange={(e) => set('players', e.target.value)} placeholder="N" />
            </Field>
            <Field label="Rondas suizas">
              {multi ? (
                <input className="field num" value={totalRounds(phases) || '—'} readOnly aria-describedby="phases-total" />
              ) : (
                <input className="field num" inputMode="numeric" value={f.swiss_rounds} onChange={(e) => set('swiss_rounds', e.target.value)} placeholder="—" />
              )}
            </Field>
            <Field label="Tarde R1 sin bye (0-1)">
              <input className="field num" inputMode="numeric" value={f.late} onChange={(e) => set('late', e.target.value)} placeholder="0" aria-describedby="late-hint" />
            </Field>
            <Field label="Tarde R1 con bye (1-0)">
              <input className="field num" inputMode="numeric" value={f.bye1} onChange={(e) => set('bye1', e.target.value)} placeholder="0" aria-describedby="late-hint" />
            </Field>
            <Field label="Tarde R2 sin bye (0-2)">
              <input className="field num" inputMode="numeric" value={f.late2} onChange={(e) => set('late2', e.target.value)} placeholder="0" aria-describedby="late-hint" />
            </Field>
            <Field label="Tarde R2 con bye (2-0)">
              <input className="field num" inputMode="numeric" value={f.bye2} onChange={(e) => set('bye2', e.target.value)} placeholder="0" aria-describedby="late-hint" />
            </Field>
          </div>
          <p id="late-hint" className="-mt-2 text-xs text-muted">
            Inscritos: quienes juegan la ronda 1 (mesas × 2, más el bye normal si lo hay). Los que llegan tarde van aparte, aunque les den bye en la ronda 1: con «missed round» empiezan perdiendo (0-1, o 0-2 si entran en la 2) y con bye, ganando (1-0 o 2-0).
            {players && late ? ` En total, ${players + late} jugadores.` : ''}
          </p>
          {official && (
            <div className="rounded-lg border border-line bg-surface-2 p-3 text-sm">
              <div className="text-xs text-muted">{official.variant}</div>
              <div className="mt-0.5">
                <span className="num font-semibold">{official.swiss}</span> rondas suizas ·{' '}
                {official.topCut ? (
                  <>
                    Top <span className="num font-semibold">{official.topCut}</span>
                    {official.topCutType === 'asymmetric' && ' asimétrico'}
                  </>
                ) : (
                  'sin Top Cut'
                )}
                {official.phase && ` · Día 2 con ${official.phase.threshold} puntos tras ${official.phase.rounds} rondas`}
              </div>
              <Button type="button" size="sm" className="mt-2" onClick={applyOfficial}>
                <Wand2 className="size-3.5" /> Usar esta estructura
              </Button>
            </div>
          )}
          <div>
            <span className="label">Fases suizas</span>
            <Choice<'one' | 'many'>
              label="Fases suizas"
              value={multi ? 'many' : 'one'}
              onChange={(v) => setMulti(v === 'many')}
              options={[
                { value: 'one', label: 'Una fase', hint: 'Lo habitual' },
                { value: 'many', label: 'Varias fases', hint: 'Con corte entre fases' },
              ]}
            />
          </div>
          {multi ? (
            <>
              <PhasesEditor value={f.phases} onChange={(v) => set('phases', v)} hasCut={f.has_top_cut} />
              <p id="phases-total" className="text-xs text-muted">
                Las rondas se numeran seguidas: {fromDrafts(f.phases).map((_, i, l) => `fase ${i + 1}, rondas ${totalRounds(l.slice(0, i)) + 1}–${totalRounds(l.slice(0, i + 1))}`).join(' · ') || '—'}.
              </p>
            </>
          ) : (
            <div>
              <span className="label">Formato de las rondas suizas</span>
              <Choice<MatchFormat> label="Formato de las rondas suizas" value={f.swiss_format} onChange={(v) => set('swiss_format', v)} options={[{ value: 'bo1', label: 'BO1' }, { value: 'bo3', label: 'BO3' }]} />
            </div>
          )}
          <div>
            <span className="label">¿Hay Top Cut?</span>
            <Choice<'yes' | 'no'> label="¿Hay Top Cut?" value={f.has_top_cut ? 'yes' : 'no'} onChange={(v) => set('has_top_cut', v === 'yes')} options={[{ value: 'no', label: 'Solo suizo' }, { value: 'yes', label: 'Suizo + Top Cut' }]} />
          </div>
          {f.has_top_cut && (
            <div className="space-y-4 rounded-lg border border-line p-3">
              <TopCutFormatQuestion value={f.top_cut_format} onChange={(v) => set('top_cut_format', v)} swiss={multi ? f.phases[0].format : f.swiss_format} category={f.category} invalid={tried && needsFormat} />
              {f.top_cut_format && (
                <div>
                  <span className="label">¿Y la final?</span>
                  <Choice<MatchFormat>
                    label="Formato de la final"
                    value={f.final_format ?? f.top_cut_format}
                    onChange={(v) => set('final_format', v)}
                    options={[
                      { value: 'bo1', label: f.top_cut_format === 'bo1' ? 'También BO1' : 'BO1' },
                      { value: 'bo3', label: f.top_cut_format === 'bo3' ? 'También BO3' : 'BO3' },
                    ]}
                  />
                  <p className="mt-1 text-xs text-muted">Algunos torneos online juegan el Top Cut a BO1 y solo la final a BO3.</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <Field label="Tamaño">
                  <select className="field" value={f.top_cut_size} onChange={(e) => set('top_cut_size', e.target.value)}>
                    {CUT_SIZES.map((n) => (
                      <option key={n} value={n}>
                        Top {n}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Tipo">
                  <select className="field" value={f.top_cut_type} onChange={(e) => set('top_cut_type', e.target.value as Tournament['top_cut_type'])}>
                    <option value="standard">Estándar</option>
                    <option value="asymmetric">Asimétrico</option>
                  </select>
                </Field>
              </div>
            </div>
          )}
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
