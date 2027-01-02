import { useMemo, useRef, useState, type ReactNode } from 'react'
import prevo from '../../data/pokemon/prevo.json'
import { detectArchetype } from '../../lib/pokemon/ptcgl'
import { listPokemon } from '../../lib/pokemon/rivalList'
import { rivalFields } from '../birmingham/shared'
import { LessonField, LossReasons, RivalConcedes } from '../birmingham/LossReasons'
import { Mulligans } from '../birmingham/Mulligans'
import { reasonsOf } from '../../lib/pokemon/quickLog'
import { customRivalIncomplete, logFields } from '../../lib/pokemon/matchRow'
import { useChanged, useSubmit } from '../../lib/useSubmit'
import { useMeta } from '../birmingham/useMeta'
import { RivalListField, RoundLogsField, type PendingLog } from './RoundLogs'
import { ClipboardPaste, Plus, Search, Trash2, X } from 'lucide-react'
import { Button, Field, Modal, cx } from '../../components/ui'
import { cutRoundLabel } from '../../lib/pokemon/structure'
import { isMultiPhase, phaseOf } from '../../lib/pokemon/phases'
import { AGREED_DRAW, decided, isAgreedDraw, isFreeWin, maxGames, resultFromGames, rivalKey, roundFormat, scored, shownResult } from '../../lib/pokemon/stats'
import { NATURES, natureLabel, natureOf, parseTeam } from '../../lib/pokemon/team'
import type { MatchFormat, RivalPokemon, RoundGame, RoundPhase, RoundResult, Tournament, TournamentRound, VgcTeam } from '../../lib/types'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'
import { RivalNote } from './DeckExtras'
import { readNextTable } from './Rivals'
import { META, SPECIES, useChampions, type Champions } from './data'
import { Combobox, DeckIcons, FORMAT_LABEL, RESULT_STYLES, SpeciesSprite, SpritePicker } from './parts'

const RESULTS: RoundGame['result'][] = ['win', 'loss', 'tie']

export function Toggle<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string; cls?: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx('min-h-10 flex-1 rounded-lg border px-2.5 text-sm whitespace-nowrap transition pointer-coarse:min-h-11', options.length > 4 && 'basis-[30%]', o.value === value ? cx('font-semibold', o.cls ?? 'border-accent bg-accent/10') : 'border-line bg-surface-2 text-muted hover:text-fg')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Games of a match: result and, in TCG, who went first in each one. */
export function GamesEditor({
  games,
  format,
  tcg,
  first,
  onChange,
  onFirst,
  extra,
}: {
  games: RoundGame[]
  format: MatchFormat
  tcg: boolean
  first: boolean | null
  onChange: (g: RoundGame[]) => void
  onFirst: (v: boolean | null) => void
  /** More fields under each game (VGC: what the rival brought). */
  extra?: (g: RoundGame, i: number, set: (patch: Partial<RoundGame>) => void) => ReactNode
}) {
  function setGame(i: number, patch: Partial<RoundGame>) {
    const next = games.map((g, j) => (j === i ? { ...g, ...patch } : g))
    if (i === 0 && 'first' in patch) onFirst(patch.first ?? null)
    onChange(decided(next.slice(0, i + 1), format) ? next.slice(0, i + 1) : next)
  }
  function addGame(r: RoundGame['result']) {
    // Loser of the previous game usually chooses to go first: suggested, always editable.
    const prev = games.at(-1)
    const guess = !tcg ? null : games.length === 0 ? first : prev?.result === 'tie' || prev?.first === null ? null : prev?.result === 'loss'
    onChange([...games, { result: r, first: guess ?? null }])
  }
  return (
    <div className="space-y-2">
      {games.map((g, i) => (
        <div key={i} className="rounded-lg border border-line p-2">
          <div className="flex items-center gap-2">
            <span className="num w-5 shrink-0 text-center text-xs text-muted">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <Toggle
                label={`Resultado de la partida ${i + 1}`}
                value={g.result}
                onChange={(v) => setGame(i, { result: v })}
                options={RESULTS.map((r) => ({ value: r, label: RESULT_STYLES[r].label, cls: RESULT_STYLES[r].cls }))}
              />
            </div>
            <button type="button" aria-label={`Quitar partida ${i + 1}`} className="grid size-8 shrink-0 place-items-center rounded-lg text-faint hover:bg-surface-2 hover:text-fg pointer-coarse:size-11" onClick={() => onChange(games.filter((_, j) => j !== i))}>
              <X className="size-4" />
            </button>
          </div>
          {tcg && format === 'bo3' && (
            <div className="mt-2 pr-10 pl-7">
              <Toggle
                label={`Salida de la partida ${i + 1}`}
                value={g.first === null ? 'x' : g.first ? 'y' : 'n'}
                onChange={(v) => setGame(i, { first: v === 'x' ? null : v === 'y' })}
                options={[{ value: 'y', label: '1.º' }, { value: 'n', label: '2.º' }, { value: 'x', label: 'Salida —' }]}
              />
            </div>
          )}
          {extra && <div className="mt-2 pl-7">{extra(g, i, (patch) => setGame(i, patch))}</div>}
        </div>
      ))}
      {!decided(games, format) && (
        <div className="flex gap-1">
          {RESULTS.map((r) => (
            <Button key={r} type="button" className="min-h-11 flex-1" onClick={() => addGame(r)}>
              {maxGames(format) > 1 && <Plus className="size-3.5" />} {RESULT_STYLES[r].label}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}

export function RoundModal({
  tournament: t,
  team,
  phase,
  number,
  round,
  onClose,
  onSaved,
}: {
  tournament: Tournament
  team: VgcTeam | null
  phase: RoundPhase
  number: number
  round: TournamentRound | null
  onClose: () => void
  onSaved: (another: boolean) => void
}) {
  const { data, create, update, remove, savedMessage } = useData()
  const toast = useToast()
  const { busy: saving, run, open: stillOpen } = useSubmit()
  const champions = useChampions()
  const tcg = t.game === 'tcg'
  const format: MatchFormat = roundFormat(t, { phase, number })

  const [games, setGames] = useState<RoundGame[]>(round && !isAgreedDraw(round) ? round.games : [])
  const [result, setResult] = useState<RoundResult | 'id' | null>(round ? shownResult(round) : null)
  const [dice, setDice] = useState<boolean | null>(round?.won_dice ?? null)
  const [first, setFirst] = useState<boolean | null>(round?.went_first ?? null)
  const [opponent, setOpponent] = useState(round?.opponent_name ?? '')
  const [rival, setRival] = useState<RivalDeck>({ id: round?.opponent_archetype ?? '', icons: round?.opponent_icons ?? [], name: round?.opponent_deck_name ?? '' })
  const [mons, setMons] = useState<RivalPokemon[]>(round?.opponent_pokemon ?? [])
  const [mine, setMine] = useState<string[]>(round?.my_pokemon ?? [])
  const [notes, setNotes] = useState(round?.notes ?? '')
  const [reasons, setReasons] = useState<string[]>(round ? reasonsOf(round) : [])
  const [lesson, setLesson] = useState(round?.lesson ?? '')
  const [mulls, setMulls] = useState(round?.mulligans ?? 0)
  const [oppMulls, setOppMulls] = useState(round?.opp_mulligans ?? 0)
  const [table, setTable] = useState(() => String(round ? (round.table_number ?? '') : phase === 'swiss' ? (readNextTable(t.id, number) ?? '') : ''))
  const own = useMemo(() => (team ? parseTeam(team.paste).mons.map((m) => m.species) : []), [team])
  const meta = useMeta()

  // ---- TCG Live logs (one per game) and the rival's published list
  const savedLogs = useMemo(() => (round ? data.ptcgl_replays.filter((r) => r.round_id === round.id).sort((a, b) => a.created_at.localeCompare(b.created_at)) : []), [data.ptcgl_replays, round])
  const [dropped, setDropped] = useState<string[]>([])
  const [pending, setPending] = useState<PendingLog[]>([])
  const keptLogs = savedLogs.filter((r) => !dropped.includes(r.id))
  const [list, setList] = useState(round?.opponent_list ?? '')
  const showList = tcg && (t.mode === 'online' || !!round?.opponent_list)
  /** The rival deck was guessed from a log, not chosen: a published list may correct it. */
  const [guessed, setGuessed] = useState(false)

  /** Most likely archetype of some Pokémon, as stored in a round. */
  function detect(pokemon: string[]): RivalDeck | null {
    if (!meta || !pokemon.length) return null
    const found = detectArchetype(meta.decks.map((d) => ({ ...d, share: Object.values(d.ev).reduce((a, v) => a + v[0], 0) })), pokemon, prevo)
    if (!found) return null
    const f = rivalFields(found)
    return { id: f.opponent_archetype, icons: f.opponent_icons, name: f.opponent_deck_name }
  }
  function addLog(p: PendingLog) {
    const at = keptLogs.length + pending.length
    setPending([...pending, p])
    const { parsed } = p
    if (parsed.result) {
      const next = [...games]
      next[at] = { ...(next[at] ?? {}), result: parsed.result, first: parsed.wentFirst }
      changeGames(next.filter(Boolean).slice(0, maxGames(format)))
    }
    if (at === 0) {
      setFirst(parsed.wentFirst)
      setDice(parsed.wonCoin)
    }
    if (!opponent.trim()) setOpponent(parsed.opponent)
    if (!rival.id) {
      const d = detect(parsed.oppPokemon)
      if (d) {
        setRival(d)
        setGuessed(true)
      }
    }
  }
  function changeList(v: string) {
    setList(v)
    if (!rival.id || guessed) {
      const d = detect(listPokemon(v))
      if (d) {
        setRival(d)
        setGuessed(true)
      }
    }
  }

  const customInvalid = tcg && customRivalIncomplete(rival)
  const changed = useChanged(games, result, dice, first, opponent, rival, mons, mine, notes, reasons, lesson, mulls, oppMulls, table, dropped, pending.length, list)
  /** Nothing was played: no games, dice or decks to record. A no-show still has a rival. */
  const unplayed = result !== null && (result === 'id' || isFreeWin(result))
  const tieInCut = phase === 'top_cut' && result === 'tie'
  const ok = !saving && result !== null && !tieInCut && !(customInvalid && !unplayed)

  function changeGames(next: RoundGame[]) {
    setGames(next)
    setResult(resultFromGames(next))
  }
  function chooseFirst(v: boolean | null) {
    setFirst(v)
    if (games.length) setGames(games.map((g, i) => (i === 0 ? { ...g, first: v } : g)))
  }

  /** What a previous try that failed half way did write, so that it is not written twice. */
  const done = useRef<{ id: string | null; logs: Set<PendingLog> }>({ id: null, logs: new Set() })
  async function save(another: boolean) {
    if (!ok || result === null) return
    const bye = result === 'bye'
    const agreed = result === 'id'
    const free = agreed || isFreeWin(result)
    const team = mons.filter((m) => m.species)
    const played = tcg ? games : games.map((g) => cleanPicks(g, team))
    // The round keeps every Pokémon I brought in some game (or the old round-level choice).
    const brought = [...new Set(played.flatMap((g) => g.mine ?? []))]
    const row = {
      tournament_id: t.id,
      phase,
      number,
      result: agreed ? ('tie' as const) : result,
      games: agreed ? [AGREED_DRAW] : free ? [] : played,
      won_dice: free || !tcg ? null : dice,
      went_first: free || !tcg ? null : (games[0]?.first ?? first),
      opponent_name: bye ? '' : opponent.trim(),
      opponent_archetype: free || !tcg ? '' : rival.id,
      opponent_icons: free || !tcg ? [] : rival.icons,
      opponent_deck_name: free || !tcg ? '' : rival.name.trim(),
      opponent_pokemon: free || tcg ? [] : team.map((m) => ({ ...m, moves: m.moves.filter(Boolean) })),
      my_pokemon: free || tcg ? [] : brought.length ? brought : mine,
      opponent_list: free || !tcg ? '' : list.trim(),
      table_number: phase === 'swiss' && result !== 'bye' && Number(table) >= 1 ? Math.min(5000, Math.floor(Number(table))) : null,
      notes,
      ...(tcg ? logFields({ result: result === 'win' || result === 'loss' || result === 'tie' ? result : null, reasons, lesson, mulls, oppMulls }, round) : {}),
    }
    // The rival's record is kept in its own card: never overwrite it from here.
    let id = round?.id ?? done.current.id
    if (id) {
      if (!(await update('tournament_rounds', id, bye ? { ...row, opponent_record: null } : row))) return
    } else id = done.current.id = (await create('tournament_rounds', { ...row, opponent_record: null }))?.id ?? null
    if (!id) return
    // The logs are kept to replay each game board by board in Road to Birmingham.
    for (const r of dropped) await remove('ptcgl_replays', r)
    for (const p of free ? [] : pending) {
      if (done.current.logs.has(p)) continue
      const kept = await create('ptcgl_replays', {
        match_id: null, round_id: id, deck_id: t.deck_id, date: t.date, player: p.parsed.player.slice(0, 60), opponent: p.parsed.opponent.slice(0, 60),
        archetype: (meta && detectArchetype(meta.decks, p.parsed.oppPokemon, prevo)?.id) || '',
        result: p.parsed.result, went_first: p.parsed.wentFirst, log_text: p.text, annotations: [],
      })
      if (!kept) return
      done.current.logs.add(p)
    }
    toast('success', savedMessage(id, round ? 'Ronda actualizada' : 'Ronda guardada'))
    if (stillOpen()) onSaved(another)
  }

  const title = phase === 'swiss' ? `Ronda ${number}${isMultiPhase(t) ? ` · Fase ${phaseOf(t, number).index + 1}` : ''}` : cutRoundLabel(t.top_cut_size, number)

  return (
    <Modal
      open
      full
      onClose={onClose}
      // Anything typed in the blocks inside (the plan against the rival…) still counts when nothing here has changed.
      dirty={changed || undefined}
      title={
        <span className="flex items-center gap-2">
          {title}
          <span className="num rounded-md border border-line px-1.5 py-0.5 text-[11px] text-muted">
            {phase === 'swiss' ? 'Suizo' : 'Top Cut'} {FORMAT_LABEL[format]}
          </span>
        </span>
      }
      footer={
        <>
          {round && (
            <Button
              variant="danger"
              className="mr-auto"
              aria-label="Eliminar ronda"
              onClick={() => {
                onClose()
                void remove('tournament_rounds', round.id)
              }}
            >
              <Trash2 className="size-4" /> <span className="max-sm:sr-only">Eliminar</span>
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          {!round && (phase === 'swiss' ? t.swiss_rounds === null || number < t.swiss_rounds : result !== null && result !== 'id' && scored(result) === 'win') && (
            <Button className="max-sm:hidden" disabled={!ok} onClick={() => void run(() => save(true))}>
              Guardar y siguiente
            </Button>
          )}
          <Button variant="primary" disabled={!ok} onClick={() => void run(() => save(false))}>
            {saving ? 'Guardando…' : 'Guardar'}
          </Button>
        </>
      }
    >
      <div className={cx('mx-auto grid max-w-6xl grid-cols-1 gap-6', tcg ? 'lg:grid-cols-[360px_minmax(0,1fr)]' : 'lg:grid-cols-[340px_minmax(0,1fr)]')}>
        {/* ------------------------------------------------------------ result */}
        <div className="space-y-5">
          {phase === 'swiss' && result !== 'bye' && (
            <label className="flex items-center gap-3">
              <span className="label mb-0 shrink-0">Mesa</span>
              <input className="field num h-9 w-24 px-2 pointer-coarse:h-11" inputMode="numeric" value={table} placeholder="—" aria-label="Número de mesa" onChange={(e) => setTable(e.target.value.replace(/\D/g, '').slice(0, 4))} />
              <span className="text-xs text-muted">Afina la probabilidad de Top Cut</span>
            </label>
          )}
          {tcg && !unplayed && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="label">Dado</span>
                <Toggle label="Ganador del dado" value={dice === null ? 'x' : dice ? 'y' : 'n'} onChange={(v) => setDice(v === 'x' ? null : v === 'y')} options={[{ value: 'y', label: 'Yo' }, { value: 'n', label: 'Rival' }, { value: 'x', label: '—' }]} />
              </div>
              <div>
                <span className="label">Salgo</span>
                <Toggle label="Orden de salida" value={first === null ? 'x' : first ? 'y' : 'n'} onChange={(v) => chooseFirst(v === 'x' ? null : v === 'y')} options={[{ value: 'y', label: '1.º' }, { value: 'n', label: '2.º' }, { value: 'x', label: '—' }]} />
              </div>
            </div>
          )}

          {tcg && !unplayed && (
            <RoundLogsField
              saved={keptLogs}
              pending={pending}
              max={maxGames(format)}
              onAdd={addLog}
              onRemovePending={(i) => setPending(pending.filter((_, j) => j !== i))}
              onRemoveSaved={(id) => setDropped([...dropped, id])}
            />
          )}

          {!unplayed && (
            <div>
              <span className="label">{format === 'bo1' ? 'Partida' : 'Partidas (al mejor de 3)'}</span>
              <GamesEditor
                games={games}
                format={format}
                tcg={tcg}
                first={first}
                onChange={changeGames}
                onFirst={setFirst}
                extra={tcg ? undefined : (g, i, set) => <GamePicks n={i + 1} game={g} own={own} team={mons} champions={champions} onChange={set} />}
              />
            </div>
          )}

          <div>
            <span className="label">Resultado de la ronda</span>
            <Toggle<RoundResult | 'id' | 'none'>
              label="Resultado de la ronda"
              value={result ?? 'none'}
              onChange={(v) => v !== 'none' && setResult(v)}
              options={(['win', 'loss', 'tie', 'id', 'bye', 'no_show'] as const)
                .filter((r) => phase === 'swiss' || (r !== 'tie' && r !== 'id'))
                .map((r) => ({ value: r, label: RESULT_STYLES[r].label, cls: RESULT_STYLES[r].cls }))}
            />
            <p className="mt-1.5 text-xs text-muted">{tieInCut ? 'En el Top Cut no puede haber empate: añade la partida que falta.' : result === 'id' ? 'Empate intencionado: 1 punto para cada uno. No se jugó, así que no cuenta en tus estadísticas de partidas.' : result === 'no_show' ? 'El rival no se presentó: ganas la ronda, pero no cuenta en tus estadísticas de partidas.' : 'Se calcula con las partidas; cámbialo si hubo abandono. Si acordasteis empatar sin jugar, elige ID.'}</p>
          </div>

          {tcg && result !== 'bye' && result !== 'id' && result !== 'no_show' && result !== null && <Mulligans mine={mulls} rival={oppMulls} onMine={setMulls} onRival={setOppMulls} />}
          {tcg && result === 'win' && <RivalConcedes reasons={reasons} onReasons={setReasons} />}
          {tcg && result === 'loss' && <LossReasons reasons={reasons} onReasons={setReasons} lesson={lesson} onLesson={setLesson} />}
          {tcg && result !== null && result !== 'loss' && (lesson || round?.lesson) && <LessonField value={lesson} onChange={setLesson} />}

          {result !== 'bye' && (
            <Field label="Nombre del rival (opcional)">
              <input className="field" value={opponent} maxLength={120} autoComplete="off" onChange={(e) => setOpponent(e.target.value)} />
            </Field>
          )}
          <Field label="Notas">
            <textarea className="field min-h-20" value={notes} maxLength={5000} onChange={(e) => setNotes(e.target.value)} placeholder="Jugadas clave, errores, side…" />
          </Field>
        </div>

        {/* ---------------------------------------------------------- opponent */}
        {!unplayed && (
          <div className="min-w-0 lg:border-l lg:border-line lg:pl-6">
            {tcg ? (
              <>
                {showList && (
                  <div className="mb-5 rounded-xl border border-line p-3">
                    <RivalListField value={list} onChange={changeList} />
                  </div>
                )}
                <RivalDeckPicker
                  value={rival}
                  onChange={(v) => {
                    setRival(v)
                    setGuessed(false)
                  }}
                  invalid={customInvalid}
                />
                <RivalNote key={`${rival.id}-${rival.icons.join()}-${rival.name}`} deckId={t.deck_id} rival={rival} />
              </>
            ) : <VgcSide mons={mons} setMons={setMons} mine={mine} setMine={setMine} team={team} max={6} perGame />}
          </div>
        )}
      </div>
    </Modal>
  )
}

// ------------------------------------------------------------ TCG rival deck
export interface RivalDeck {
  id: string
  icons: string[]
  name: string
}

const TOP = 30
/** Catch-all rival for decks outside the meta, shown with the Substitute doll. */
export const OTHERS: RivalDeck = { id: 'other', icons: ['substitute'], name: 'Otros' }
const OTHERS_KEY = rivalKey({ opponent_archetype: OTHERS.id, opponent_icons: OTHERS.icons, opponent_deck_name: OTHERS.name })

export function RivalDeckPicker({ value, onChange, invalid }: { value: RivalDeck; onChange: (v: RivalDeck) => void; invalid: boolean }) {
  const { data } = useData()
  const [query, setQuery] = useState('')
  const [all, setAll] = useState(false)

  // Custom decks already met, so they are one tap away next time.
  const customs = useMemo(() => {
    const m = new Map<string, RivalDeck>()
    for (const r of [...data.tournament_rounds, ...data.pokemon_matches]) if (r.opponent_archetype === 'other' && rivalKey(r) !== OTHERS_KEY) m.set(rivalKey(r), { id: 'other', icons: r.opponent_icons, name: r.opponent_deck_name })
    return [...m.values()]
  }, [data.tournament_rounds, data.pokemon_matches])

  const q = query.trim().toLowerCase()
  const list = META.archetypes.filter((a) => !q || a.name.toLowerCase().includes(q) || a.icons.some((i) => i.includes(q)))
  const shown = q || all ? list : list.slice(0, TOP)
  const key = value.id ? rivalKey({ opponent_archetype: value.id, opponent_icons: value.icons, opponent_deck_name: value.name }) : ''

  const tile = (d: RivalDeck, selected: boolean, k: string) => (
    <button
      key={k}
      type="button"
      aria-pressed={selected}
      aria-label={d.name}
      title={d.name}
      onClick={() => onChange(selected ? { id: '', icons: [], name: '' } : d)}
      className={cx('flex min-h-[72px] min-w-0 flex-col items-center justify-center gap-1 rounded-lg border px-1 py-1.5 transition', selected ? 'border-accent bg-accent/10' : 'border-line bg-surface-2 hover:border-line-strong')}
    >
      <DeckIcons icons={d.icons} size={40} label={d.name} />
      <span className="line-clamp-1 w-full text-center text-[10px] leading-tight text-muted">{d.name}</span>
    </button>
  )

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="label mb-0">Mazo del rival · {META.format}</span>
        <label className="relative w-full sm:w-56">
          <span className="sr-only">Buscar arquetipo</span>
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-faint" />
          <input className="field pl-8" placeholder="Buscar mazo o Pokémon…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-1.5">
        {(!q || 'otros sustituto substitute'.includes(q)) && tile(OTHERS, key === OTHERS_KEY, OTHERS_KEY)}
        {shown.map((a) => tile({ id: a.id, icons: a.icons, name: a.name }, value.id === a.id, a.id))}
        {customs
          .filter((c) => !q || c.name.toLowerCase().includes(q) || c.icons.some((i) => i.includes(q)))
          .map((c) => {
            const k = rivalKey({ opponent_archetype: 'other', opponent_icons: c.icons, opponent_deck_name: c.name })
            return tile({ ...c, name: c.name || 'Personalizado' }, key === k, k)
          })}
        <button
          type="button"
          aria-pressed={value.id === 'other' && key !== OTHERS_KEY}
          onClick={() => onChange(value.id === 'other' && key !== OTHERS_KEY ? { id: '', icons: [], name: '' } : { id: 'other', icons: [], name: '' })}
          className={cx('flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-xs font-semibold transition', value.id === 'other' && key !== OTHERS_KEY ? 'border-accent bg-accent/10' : 'border-line-strong text-muted hover:text-fg')}
        >
          <Plus className="size-5" /> Personalizado
        </button>
      </div>

      {!q && list.length > TOP && (
        <button type="button" className="mt-3 min-h-9 text-sm font-medium text-accent hover:underline pointer-coarse:min-h-11" onClick={() => setAll((x) => !x)}>
          {all ? 'Ver solo los más jugados' : `Ver los ${list.length} arquetipos`}
        </button>
      )}

      {value.id === 'other' && key !== OTHERS_KEY && (
        <div className="mt-4 space-y-3">
          <div>
            <span className="label">Pokémon representativos (1 o 2)</span>
            <SpritePicker value={value.icons} onChange={(icons) => onChange({ ...value, icons })} />
            {invalid && <p className="mt-1.5 text-xs text-amber-800 dark:text-amber-300">Elige al menos un Pokémon o escribe el nombre del mazo.</p>}
          </div>
          <Field label="Nombre del mazo">
            <input className="field" value={value.name} maxLength={120} onChange={(e) => onChange({ ...value, name: e.target.value })} placeholder="Personalizado" />
          </Field>
        </div>
      )}
    </div>
  )
}

// ------------------------------------------------------------------ VGC side
const NATURE_OPTIONS = NATURES.map((n) => ({ value: n[0], label: natureLabel(n[0]) }))
/** A team exported from Showdown, Limitless or Pokepaste, as rival Pokémon. */
export function rivalFromPaste(text: string): RivalPokemon[] {
  return parseTeam(text)
    .mons.filter((m) => m.species)
    .map((m) => ({ species: m.species, item: m.item, nature: natureOf(m.nature)?.[0] ?? '', moves: [0, 1, 2, 3].map((i) => m.moves[i] ?? '') }))
}

const blank = (): RivalPokemon => ({ species: '', item: '', nature: '', moves: ['', '', '', ''] })

/** `max`: 4 when only the Pokémon seen are known, 6 for the whole rival team (tournaments). */
/** `perGame`: my picks are chosen in each game, not here. */
export function VgcSide({ mons, setMons, mine, setMine, team, max = 4, perGame = false }: { mons: RivalPokemon[]; setMons: (m: RivalPokemon[]) => void; mine: string[]; setMine: (m: string[]) => void; team: VgcTeam | null; max?: number; perGame?: boolean }) {
  const champions = useChampions()
  const own = useMemo(() => (team ? parseTeam(team.paste).mons.map((m) => m.species) : []), [team])
  const slots = [...mons, ...(mons.length < max ? [blank()] : [])]
  const [pasting, setPasting] = useState(false)
  const [paste, setPaste] = useState('')
  const [pasteError, setPasteError] = useState('')

  function importPaste() {
    const next = rivalFromPaste(paste).slice(0, max)
    if (!next.length) return setPasteError('No se ha reconocido ningún Pokémon. Pega el equipo tal cual lo exporta Showdown o Limitless.')
    setMons(next)
    setPaste('')
    setPasteError('')
    setPasting(false)
  }
  const set = (i: number, p: RivalPokemon) => setMons(i < mons.length ? mons.map((m, j) => (j === i ? p : m)) : [...mons, p])

  const speciesOptions = useMemo(() => {
    const legal = champions ? champions.species : []
    const seen = new Set(legal)
    const rest = SPECIES.filter((s) => !seen.has(s.name)).map((s) => s.name)
    return [...legal, ...rest].map((name) => ({ value: name, label: name, icon: <SpeciesSprite species={name} size={28} /> }))
  }, [champions])

  return (
    <div className="space-y-5">
      {!perGame && <div>
        <span className="label">Mis 4 elegidos</span>
        {own.length ? (
          <div className="flex flex-wrap gap-1.5">
            {own.map((s) => {
              const on = mine.includes(s)
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  aria-label={s}
                  title={s}
                  onClick={() => setMine(on ? mine.filter((x) => x !== s) : mine.length < 4 ? [...mine, s] : mine)}
                  className={cx('grid size-14 place-items-center rounded-lg border transition', on ? 'border-accent bg-accent/10' : 'border-line bg-surface-2 opacity-60 hover:opacity-100')}
                >
                  <SpeciesSprite species={s} size={44} />
                </button>
              )
            })}
          </div>
        ) : (
          <p className="text-sm text-muted">Asigna un equipo para marcar qué Pokémon llevaste.</p>
        )}
      </div>}

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="label">{max > 4 ? `Equipo del rival (hasta ${max})` : `Pokémon del rival (hasta ${max})`}</span>
          {max > 4 && (
            <button type="button" className="mb-1.5 inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-accent hover:underline pointer-coarse:min-h-11" onClick={() => setPasting((x) => !x)}>
              <ClipboardPaste className="size-4" /> Pegar equipo
            </button>
          )}
        </div>
        {max > 4 && <p className="-mt-1 mb-2 text-xs text-muted">Apunta los 6; en cada partida marcas cuáles sacó y cuál megaevolucionó.</p>}
        {pasting && (
          <div className="mb-3 space-y-2 rounded-lg border border-line p-3">
            <textarea
              className="field min-h-40 font-mono text-xs"
              aria-label="Equipo del rival en formato Showdown"
              placeholder={'Raichu @ Raichunite Y\nAbility: Lightning Rod\nTimid Nature\n- Zap Cannon\n…'}
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
            />
            {pasteError && <p className="text-xs text-amber-800 dark:text-amber-300">{pasteError}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setPasting(false)}>
                Cancelar
              </Button>
              <Button type="button" variant="primary" disabled={!paste.trim()} onClick={importPaste}>
                {mons.length ? 'Reemplazar equipo' : 'Importar'}
              </Button>
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {slots.map((m, i) => (
            <RivalMon key={i} index={i} mon={m} champions={champions} speciesOptions={speciesOptions} onChange={(p) => set(i, p)} onRemove={i < mons.length ? () => setMons(mons.filter((_, j) => j !== i)) : undefined} />
          ))}
        </div>
      </div>
    </div>
  )
}

function RivalMon({
  index,
  mon,
  champions,
  speciesOptions,
  onChange,
  onRemove,
}: {
  index: number
  mon: RivalPokemon
  champions: Champions | null
  speciesOptions: { value: string; label: string }[]
  onChange: (m: RivalPokemon) => void
  onRemove?: () => void
}) {
  const n = index + 1
  const learn = champions?.get(mon.species)?.moves
  const moveOptions = useMemo(() => (learn?.length ? learn : (champions?.moveList ?? [])).map((m) => ({ value: m, label: m })), [learn, champions])
  const itemOptions = useMemo(() => {
    const items = champions?.itemList ?? []
    // The stone of this species first, then the rest.
    const stones = items.filter((i) => champions?.mega(mon.species, i))
    return [...stones, ...items.filter((i) => !stones.includes(i))].map((i) => ({ value: i, label: i }))
  }, [champions, mon.species])
  const moves = [0, 1, 2, 3].map((i) => mon.moves[i] ?? '')

  return (
    <div className="rounded-lg border border-line p-3">
      <div className="flex items-center gap-2">
        <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-surface-2">
          {mon.species ? <SpeciesSprite species={champions?.mega(mon.species, mon.item) ?? mon.species} size={44} label={mon.species} /> : <span className="num text-sm text-faint">{n}</span>}
        </span>
        <Combobox className="min-w-0 flex-1" label={`Especie del rival ${n}`} placeholder="Pokémon…" value={mon.species} options={speciesOptions} onChange={(species) => onChange({ ...mon, species })} />
        {onRemove && (
          <button type="button" onClick={onRemove} aria-label={`Quitar Pokémon ${n}`} className="grid size-9 shrink-0 place-items-center rounded-lg text-faint hover:bg-surface-2 hover:text-fg pointer-coarse:size-11">
            <X className="size-4" />
          </button>
        )}
      </div>
      {mon.species && (
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Combobox label={`Objeto del rival ${n}`} placeholder="Objeto" value={mon.item} options={itemOptions} free onChange={(item) => onChange({ ...mon, item })} />
          <select className="field" aria-label={`Naturaleza del rival ${n}`} value={mon.nature} onChange={(e) => onChange({ ...mon, nature: e.target.value })}>
            <option value="">Naturaleza</option>
            {NATURE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {moves.map((mv, i) => (
            <Combobox
              key={i}
              label={`Movimiento ${i + 1} del rival ${n}`}
              placeholder={`Movimiento ${i + 1}`}
              value={mv}
              options={moveOptions.filter((o) => o.value === mv || !moves.includes(o.value))}
              free
              onChange={(v) => onChange({ ...mon, moves: moves.map((x, j) => (j === i ? v : x)) })}
            />
          ))}
        </div>
      )}
    </div>
  )
}


// ------------------------------------------------- VGC picks of each game
/** Picks that still exist in the rival team; the mega must be one of them. */
export function cleanPicks(g: RoundGame, team: RivalPokemon[]): RoundGame {
  const species = new Set(team.map((m) => m.species).filter(Boolean))
  const rival = (g.rival ?? []).filter((s) => species.has(s)).slice(0, 4)
  const mega = g.rival_mega && species.has(g.rival_mega) && (!rival.length || rival.includes(g.rival_mega)) ? g.rival_mega : ''
  const { mine: _y, rival: _r, rival_mega: _m, ...rest } = g
  const mine = [...new Set(g.mine ?? [])].slice(0, 4)
  return { ...rest, ...(mine.length ? { mine } : {}), ...(rival.length ? { rival } : {}), ...(mega ? { rival_mega: mega } : {}) }
}

/** Mega forme of a rival Pokémon: from its stone, or the only one its species has. */
function megaForme(champions: Champions | null, m: RivalPokemon): string | null {
  if (!champions) return null
  const byItem = champions.mega(m.species, m.item)
  if (byItem) return byItem
  const formes = new Set(champions.itemList.map((i) => champions.mega(m.species, i)).filter((x): x is string => !!x))
  return formes.size === 1 ? [...formes][0] : null
}

/** Up to 4 sprites chosen from a team. */
function PickRow({ label, species, picked, onChange }: { label: string; species: string[]; picked: string[]; onChange: (p: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1">
      {species.map((s) => {
        const on = picked.includes(s)
        return (
          <button
            key={s}
            type="button"
            aria-pressed={on}
            aria-label={`${s} ${label}`}
            title={s}
            disabled={!on && picked.length >= 4}
            onClick={() => onChange(on ? picked.filter((x) => x !== s) : [...picked, s])}
            className={cx('grid size-11 place-items-center rounded-lg border transition', on ? 'border-accent bg-accent/10' : 'border-line bg-surface-2 opacity-50 hover:opacity-100 disabled:hover:opacity-50')}
          >
            <SpeciesSprite species={s} size={36} />
          </button>
        )
      })}
    </div>
  )
}

function GamePicks({ n, game, own, team, champions, onChange }: { n: number; game: RoundGame; own: string[]; team: RivalPokemon[]; champions: Champions | null; onChange: (p: Partial<RoundGame>) => void }) {
  const mine = (game.mine ?? []).filter((s) => own.includes(s))
  const myRow = (
    <div>
      <span className="mb-1 block text-[11px] text-muted">
        Yo saqué <span className="num">{mine.length}/4</span>
      </span>
      {own.length ? <PickRow label={`mío en la partida ${n}`} species={own} picked={mine} onChange={(p) => onChange({ mine: p })} /> : <p className="text-xs text-muted">Asigna un equipo al torneo para marcar qué sacaste.</p>}
    </div>
  )
  const mons = team.filter((m) => m.species)
  if (!mons.length)
    return (
      <div className="space-y-2">
        {myRow}
        <p className="text-xs text-muted">Añade el equipo del rival para marcar qué sacó.</p>
      </div>
    )
  const present = new Set(mons.map((m) => m.species))
  const brought = (game.rival ?? []).filter((s) => present.has(s))
  const mega = game.rival_mega && present.has(game.rival_mega) ? game.rival_mega : ''
  // Mega candidates: those brought (or the whole team), preferring the ones that can mega evolve.
  const pool = brought.length ? mons.filter((m) => brought.includes(m.species)) : mons
  const able = pool.filter((m) => megaForme(champions, m))
  const megaOptions = able.length ? able : pool

  return (
    <div className="space-y-2">
      {myRow}
      <div>
        <span className="mb-1 block text-[11px] text-muted">
          Rival sacó <span className="num">{brought.length}/4</span>
        </span>
        <PickRow
          label={`del rival en la partida ${n}`}
          species={mons.map((m) => m.species)}
          picked={brought}
          onChange={(next) => onChange({ rival: next, rival_mega: mega && next.length && !next.includes(mega) ? '' : mega })}
        />
      </div>
      <div>
        <span className="mb-1 block text-[11px] text-muted">Mega del rival</span>
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            aria-pressed={!mega}
            onClick={() => onChange({ rival_mega: '' })}
            className={cx('min-h-11 rounded-lg border px-2.5 text-xs transition', !mega ? 'border-accent bg-accent/10 font-semibold' : 'border-line bg-surface-2 text-muted hover:text-fg')}
          >
            Ninguna
          </button>
          {megaOptions.map((m) => {
            const on = mega === m.species
            return (
              <button
                key={m.species}
                type="button"
                aria-pressed={on}
                aria-label={`Mega ${m.species} en la partida ${n}`}
                title={`Mega ${m.species}`}
                onClick={() => onChange({ rival_mega: on ? '' : m.species })}
                className={cx('grid size-11 place-items-center rounded-lg border transition', on ? 'border-accent bg-accent/10' : 'border-line bg-surface-2 opacity-50 hover:opacity-100')}
              >
                <SpeciesSprite species={megaForme(champions, m) ?? m.species} size={36} label={`Mega ${m.species}`} />
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
