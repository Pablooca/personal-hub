import { useMemo, useState } from 'react'
import { ArrowLeft, Calculator as CalcIcon, Copy, FileDown, FileText, Flag, ImageDown, ScrollText, Pencil, Plus, Trash2, Trophy } from 'lucide-react'
import { DeckExport } from './DeckExport'
import { DecklistExport } from './DecklistExport'
import { Badge, Button, Card, Empty, Field, Modal, Stat, cx } from '../../components/ui'
import { fromDateKey } from '../../lib/dates'
import { capitalize, fmtDate } from '../../lib/format'
import { asymmetricCap, CATEGORY_LABELS, bracketOf, cpForPlacement, cutRoundLabel, eventKind, placementLabel, structureFor } from '../../lib/pokemon/structure'
import { gatesOf, observedDropRate, type SimConfig } from '../../lib/pokemon/simulate'
import { isMultiPhase, phaseOf, ruleText, standing, swissFormatOf, swissPhases, type PhaseSpan } from '../../lib/pokemon/phases'
import { cutFormatOf, fieldSize, lateByeList, lateList, lateTotal, knownDrops, recordText, roundFormat, shownResult, swissRecord, wasPlayed } from '../../lib/pokemon/stats'
import type { MatchFormat, RoundPhase, Tournament, TournamentRound } from '../../lib/types'
import { useChanged, useSubmit } from '../../lib/useSubmit'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'
import type { CalcSeed } from './Calculator'
import { ChancesCard, RivalsCard } from './Rivals'
import { RoundModal } from './RoundModal'
import { RunExport } from './RunExport'
import { RoundTimer } from './RoundTimer'
import { TieNote } from './TieNote'
import { useTies } from '../birmingham/useMeta'
import { OwnMatchups } from './OwnMatchups'
import { SummaryCard } from './SummaryCard'
import { useWinRate } from './useWinRate'
import { CUT_SIZES, PlacementFields, TopCutFormatQuestion, TournamentForm } from './TournamentForm'
import { OwnIcons, STATUS_LABELS } from './Tournaments'
import { DeckIcons, FORMAT_LABEL, RESULT_STYLES, SpeciesSprite } from './parts'

/** TCG at BO3: the only matches that can end in a tie. */
const canTie = (t: Tournament) => t.game === 'tcg' && t.swiss_format === 'bo3'

/** Simulator settings that match a tournament. `tieRate`: real share of ties of a BO3 (see useTies). */
export function simFor(t: Tournament, tieRate: number): SimConfig | null {
  const players = fieldSize(t)
  if (!players || !t.swiss_rounds) return null
  const official = structureFor(t.game, eventKind(t.category, t.mode), t.players ?? players)
  const phases = isMultiPhase(t) ? swissPhases(t) : null
  // The rule of the last phase says who gets into the top cut.
  const cutRule = (t.has_top_cut && phases?.at(-1)?.advance) || null
  const late = lateList(t)
  const lateBye = lateByeList(t)
  const gates = phases?.slice(0, -1).flatMap((p) => (p.advance ? [{ round: p.to!, rule: p.advance, known: p.advanced }] : []))
  return {
    players,
    late,
    lateBye,
    rounds: t.swiss_rounds,
    tieRate: canTie(t) ? tieRate : 0,
    owp: t.mode === 'online' ? 'limitless' : 'handbook',
    drops: knownDrops(t.round_drops),
    // Future rounds: the same share of players keeps leaving as in the rounds with drops noted (0 until there is one).
    dropRate: observedDropRate({ players, late, lateBye, gates }, t.round_drops ?? []),
    phase: !phases && official?.phase && official.swiss === t.swiss_rounds ? official.phase : null,
    gates,
    cutRule,
    topCut: t.has_top_cut ? (t.top_cut_size ?? cutRule?.top ?? cutRule?.max ?? 0) : 0,
    topCutType: t.top_cut_type,
    cap: asymmetricCap(t.game),
  }
}

export function TournamentDetail({ tournament: t, onBack, onCalculator }: { tournament: Tournament; onBack: () => void; onCalculator: (s: CalcSeed) => void }) {
  const { data, update, remove, create, savedMessage } = useData()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [pdf, setPdf] = useState(false)
  const [picture, setPicture] = useState(false)
  const [deckPicture, setDeckPicture] = useState(false)
  const [round, setRound] = useState<{ phase: RoundPhase; number: number; row: TournamentRound | null } | null>(null)
  const [askCut, setAskCut] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const rounds = useMemo(
    () => data.tournament_rounds.filter((r) => r.tournament_id === t.id).sort((a, b) => a.phase.localeCompare(b.phase) || a.number - b.number || a.created_at.localeCompare(b.created_at)),
    [data.tournament_rounds, t.id],
  )
  const swiss = rounds.filter((r) => r.phase === 'swiss')
  const cut = rounds.filter((r) => r.phase === 'top_cut')
  const rec = useMemo(() => swissRecord(rounds), [rounds])
  const deck = data.tcg_decks.find((d) => d.id === t.deck_id) ?? null
  const team = data.vgc_teams.find((d) => d.id === t.team_id) ?? null
  const swissDone = t.swiss_rounds !== null && swiss.length >= t.swiss_rounds
  const phases = swissPhases(t)
  // Still playing: everyone, minus the drops noted (or those who went on, once noted).
  const drops = knownDrops(t.round_drops)
  const cutBefore = phases.filter((p) => p.advanced && p.to !== null && swiss.length >= p.to).at(-1)
  const left = cutBefore ? cutBefore.advanced! - drops.slice(cutBefore.to!).reduce((a, b) => a + b, 0) : t.players ? fieldSize(t)! - drops.reduce((a, b) => a + b, 0) : null
  const multi = phases.length > 1
  /** My points at the end of a phase (or so far). */
  const pointsAfter = (ph: PhaseSpan) => swissRecord(swiss.filter((r) => ph.to === null || r.number <= ph.to)).points
  const eliminated = cut.some((r) => r.result === 'loss')

  const ties = useTies(canTie(t))
  /** The event itself (phases, cuts): known at once. Odds wait for the real tie rate. */
  const shape = useMemo(() => simFor(t, ties.rate ?? 0), [t, ties.rate])
  const cfg = ties.rate === null ? null : shape
  // The bracket has no ties: its odds need not wait.
  const chancesCfg = cfg ?? (t.made_top_cut || cut.length > 0 ? shape : null)
  const gates = useMemo(() => (shape ? gatesOf(shape) : []), [shape])
  const win = useWinRate(t)
  const over = t.status === 'finished' || t.status === 'dropped'
  const next = (list: TournamentRound[]) => list.reduce((a, r) => Math.max(a, r.number), 0) + 1

  function addRound(phase: RoundPhase) {
    if (phase === 'top_cut' && (!t.has_top_cut || !t.top_cut_format || !t.made_top_cut)) {
      setAskCut(true)
      return
    }
    setRound({ phase, number: next(phase === 'swiss' ? swiss : cut), row: null })
  }

  async function duplicate() {
    const { id: _i, user_id: _u, created_at: _c, ...rest } = t
    const copy = await create('tournaments', { ...rest, name: `${t.name} (copia)`.slice(0, 160), status: 'planned', placement_bracket: null, placement: null, cp: null, made_top_cut: false, round_drops: [], swiss_phases: t.swiss_phases.map((p) => ({ rounds: p.rounds, format: p.format, advance: p.advance })) })
    if (!copy) return
    toast('success', savedMessage(copy.id, 'Torneo duplicado'))
    onBack()
  }

  const logs = useMemo(() => {
    const m = new Map<string, number>()
    for (const r of data.ptcgl_replays) if (r.round_id) m.set(r.round_id, (m.get(r.round_id) ?? 0) + 1)
    return m
  }, [data.ptcgl_replays])

  const roundRow = (r: TournamentRound) => {
    const f = roundFormat(t, r)
    const st = RESULT_STYLES[shownResult(r)]
    return (
      <li key={r.id}>
        <button type="button" onClick={() => setRound({ phase: r.phase, number: r.number, row: r })} className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left transition hover:bg-surface-2">
          <span className="num w-10 shrink-0 text-xs text-muted">{r.phase === 'swiss' ? `R${r.number}` : ''}</span>
          <span className={cx('grid size-8 shrink-0 place-items-center rounded-lg border text-sm font-bold', st.cls)} title={st.label}>
            {st.short}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {r.phase === 'top_cut' && <span className="text-sm font-semibold">{cutRoundLabel(t.top_cut_size, r.number)}</span>}
              {!wasPlayed(r) ? (
                <span className="text-sm text-muted">{shownResult(r) === 'id' ? 'Empate intencionado' : st.label}</span>
              ) : t.game === 'tcg' ? (
                <>
                  <DeckIcons icons={r.opponent_icons} size={30} label={r.opponent_deck_name || 'Mazo sin identificar'} />
                  <span className="truncate text-xs text-muted">{r.opponent_deck_name}</span>
                </>
              ) : (
                <span className="flex -space-x-1.5">
                  {r.opponent_pokemon.filter((p) => p.species).map((p, i) => {
                    const brought = r.games.some((g) => g.rival?.length) ? r.games.filter((g) => g.rival?.includes(p.species)).length : null
                    const megas = r.games.filter((g) => g.rival_mega === p.species).length
                    const label = [[p.species, p.item].filter(Boolean).join(' @ '), brought !== null && `en ${brought} de ${r.games.length} partidas`, megas > 0 && `mega en ${megas}`].filter(Boolean).join(' · ')
                    return (
                      <span key={i} className={cx('relative', brought === 0 && 'opacity-35')}>
                        <SpeciesSprite species={p.species} size={32} label={label} />
                        {megas > 0 && <span aria-hidden className="absolute -right-0.5 -bottom-0.5 rounded bg-accent px-0.5 text-[8px] leading-tight font-bold text-accent-fg">M</span>}
                      </span>
                    )
                  })}
                  {!r.opponent_pokemon.length && <span className="text-xs text-muted">Sin Pokémon registrados</span>}
                </span>
              )}
            </span>
            {(r.opponent_name || logs.get(r.id) || r.opponent_list) && (
              <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                {r.opponent_name && <span className="truncate">vs. {r.opponent_name}</span>}
                {!!logs.get(r.id) && (
                  <span className="inline-flex items-center gap-0.5 text-faint" title="Partidas con Game Log: se ven en Replays de Road to Birmingham">
                    <ScrollText className="size-3" /> {logs.get(r.id)} log{logs.get(r.id)! > 1 ? 's' : ''}
                  </span>
                )}
                {r.opponent_list && (
                  <span className="inline-flex items-center gap-0.5 text-faint" title="Lista del rival guardada">
                    <FileText className="size-3" /> lista
                  </span>
                )}
              </span>
            )}
          </span>
          <span className="flex shrink-0 flex-col items-end gap-0.5 text-xs text-muted">
            <span className="num">
              {FORMAT_LABEL[f]}
              {wasPlayed(r) && r.games.length > 0 && f === 'bo3' && ` · ${r.games.filter((g) => g.result === 'win').length}-${r.games.filter((g) => g.result === 'loss').length}`}
            </span>
            {t.game === 'tcg' && wasPlayed(r) && (
              <span>
                {r.went_first === null ? '' : r.went_first ? '1.º' : '2.º'}
                {r.won_dice !== null && (r.went_first !== null ? ' · ' : '')}
                {r.won_dice !== null && (r.won_dice ? 'dado ✓' : 'dado ✗')}
              </span>
            )}
          </span>
        </button>
      </li>
    )
  }

  return (
    <>
      <button type="button" onClick={onBack} className="mb-3 inline-flex min-h-9 items-center gap-1.5 text-sm text-muted hover:text-fg pointer-coarse:min-h-11">
        <ArrowLeft className="size-4" /> Torneos
      </button>

      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge className="border-line-strong text-fg">{t.game.toUpperCase()}</Badge>
            <Badge className={STATUS_LABELS[t.status].cls}>{STATUS_LABELS[t.status].label}</Badge>
            <span className="text-xs text-muted">
              {CATEGORY_LABELS[t.category]} · {t.format}
            </span>
          </div>
          <h2 className="mt-1.5 text-lg font-semibold break-words sm:text-xl">{t.name}</h2>
          <p className="mt-0.5 text-sm text-muted">
            {capitalize(fmtDate(fromDateKey(t.date), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))} · {t.mode === 'online' ? 'Online' : t.location || 'Presencial'}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <OwnIcons deck={deck} team={team} size={34} />
            <span className="text-sm">{deck?.name ?? team?.name ?? <span className="text-muted">{t.game === 'tcg' ? 'Sin mazo asignado' : 'Sin equipo asignado'}</span>}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {deck && (
            <Button onClick={() => setPdf(true)}>
              <FileDown className="size-4" /> Lista en PDF
            </Button>
          )}
          {deck && (
            <Button onClick={() => setDeckPicture(true)}>
              <ImageDown className="size-4" /> Mazo en imagen
            </Button>
          )}
          {rounds.length > 0 && (
            <Button onClick={() => setPicture(true)}>
              <ImageDown className="size-4" /> Run en imagen
            </Button>
          )}
          <Button onClick={() => setEditing(true)}>
            <Pencil className="size-4" /> Editar
          </Button>
          <Button size="icon" className="size-9" onClick={() => void duplicate()} aria-label="Duplicar torneo" title="Duplicar">
            <Copy className="size-4" />
          </Button>
          <Button variant="danger" size="icon" className="size-9" onClick={() => setConfirming(true)} aria-label="Eliminar torneo" title="Eliminar">
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Suizo" value={rec.rounds ? recordText(rec) : '—'} hint={`${rec.rounds}${t.swiss_rounds ? ` de ${t.swiss_rounds}` : ''} rondas · ${multi ? `${phases.length} fases` : FORMAT_LABEL[t.swiss_format]}`} />
        <Stat label="Puntos" value={rec.points} hint={t.players ? `${t.players}${lateTotal(t) ? ` + ${lateTotal(t)} tarde` : ''} inscritos${left !== null && left !== fieldSize(t) ? ` · quedan ${left}` : ''}` : 'Inscritos sin indicar'} />
        <Stat
          label="Top Cut"
          value={t.has_top_cut ? (t.top_cut_format ? `${FORMAT_LABEL[t.top_cut_format]}${t.final_format && t.final_format !== t.top_cut_format ? ` · final ${FORMAT_LABEL[t.final_format]}` : ''}` : '¿BO1 o BO3?') : 'No'}
          hint={t.has_top_cut ? `Top ${t.top_cut_size ?? '—'}${t.top_cut_type === 'asymmetric' ? ' asimétrico' : ''}${t.made_top_cut ? ' · clasificado' : ''}` : 'Solo rondas suizas'}
        />
        <Stat label="Resultado" value={<span className="text-lg sm:text-xl">{placementLabel(t) ?? '—'}</span>} hint={t.cp !== null ? `${t.cp} CP` : 'CP sin registrar'} icon={<Trophy className="size-4" />} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          {over && rounds.length > 0 && <SummaryCard tournament={t} rounds={rounds} cfg={cfg} gates={gates} winPct={win.pct} />}
          {phases.map((ph) => {
            const list = swiss.filter((r) => phaseOf(t, r.number).index === ph.index)
            const current = phaseOf(t, next(swiss)).index === ph.index
            const started = list.length > 0 || current
            // A later phase I never reached is not worth a card once the event is over.
            if (ph.index > 0 && !list.length && (t.status === 'finished' || t.status === 'dropped')) return null
            return (
              <Card
                key={ph.index}
                title={multi ? `Fase suiza ${ph.index + 1} · ${ph.rounds} rondas ${FORMAT_LABEL[ph.format]}` : `Fase suiza · ${FORMAT_LABEL[ph.format]}`}
                bodyClass="p-0"
                action={
                  current && (
                    <Button size="sm" variant={swissDone ? 'secondary' : 'primary'} onClick={() => addRound('swiss')}>
                      <Plus className="size-3.5" /> Ronda {next(swiss)}
                    </Button>
                  )
                }
              >
                {list.length ? (
                  <ul className="divide-y divide-line">{list.map(roundRow)}</ul>
                ) : (
                  <div className="p-4">
                    <Empty>{ph.index === 0 ? 'Aún no hay rondas. Añade la primera cuando empiece el torneo.' : started ? 'Empieza esta fase con la siguiente ronda.' : `Empieza en la ronda ${ph.from}.`}</Empty>
                  </div>
                )}
                {ph.advance && (ph.index === 0 || list.length > 0 || current) && <AdvanceNote phase={ph} last={ph.index === phases.length - 1} points={pointsAfter(ph)} remaining={ph.to === null ? null : Math.max(0, ph.to - Math.max(ph.from - 1, ...list.map((r) => r.number)))} />}
              </Card>
            )
          })}

          {swiss.some((r) => r.result !== 'bye') && <RivalsCard tournament={t} rounds={swiss} gates={gates} />}

          {(t.made_top_cut || cut.length > 0) && (
            <Card
              title={`Top Cut · ${t.top_cut_format ? FORMAT_LABEL[t.top_cut_format] : 'formato sin definir'}${t.final_format && t.final_format !== t.top_cut_format ? ` (final ${FORMAT_LABEL[t.final_format]})` : ''}`}
              bodyClass="p-0"
              action={
                !eliminated && (
                  <Button size="sm" variant="primary" onClick={() => addRound('top_cut')}>
                    <Plus className="size-3.5" /> {cutRoundLabel(t.top_cut_size, next(cut))}
                  </Button>
                )
              }
            >
              {cut.length ? (
                <ul className="divide-y divide-line">{cut.map(roundRow)}</ul>
              ) : (
                <div className="p-4">
                  <Empty>¡Clasificado! Registra aquí las eliminatorias.</Empty>
                </div>
              )}
            </Card>
          )}

          <div className="flex flex-wrap gap-2">
            {!t.made_top_cut && swiss.length > 0 && (
              <Button onClick={() => setAskCut(true)}>
                <Trophy className="size-4" /> He pasado a Top Cut
              </Button>
            )}
            {t.status !== 'finished' && rounds.length > 0 && (
              <Button onClick={() => setFinishing(true)}>
                <Flag className="size-4" /> Finalizar torneo
              </Button>
            )}
          </div>
          {t.notes && (
            <Card title="Notas">
              <p className="text-sm whitespace-pre-wrap">{t.notes}</p>
            </Card>
          )}
        </div>

        <aside className="min-w-0">
          {(t.status === 'in_progress' || t.status === 'planned') && <RoundTimer id={t.id} format={cut.length || t.made_top_cut ? cutFormatOf(t, cut.length + 1) : swissFormatOf(t, next(swiss))} />}
          <Card title="Posibilidades">
            {chancesCfg ? (
              <ChancesCard tournament={t} cfg={chancesCfg} swiss={swiss} cut={cut} win={win} ties={ties} />
            ) : shape ? (
              <TieNote ties={ties} className="text-sm text-muted" />
            ) : (
              <p className="text-sm text-muted">Indica los inscritos y las rondas suizas para calcular tus opciones.</p>
            )}
            {t.players && (
              <Button
                size="sm"
                className="mt-4 w-full"
                onClick={() =>
                  onCalculator({
                    key: `${t.id}-${rounds.length}`,
                    name: t.name,
                    game: t.game,
                    kind: eventKind(t.category, t.mode),
                    players: fieldSize(t)!,
                    late: lateList(t),
                    lateBye: lateByeList(t),
                    drops: t.round_drops ?? [],
                    rounds: t.swiss_rounds,
                    topCut: t.has_top_cut ? t.top_cut_size : 0,
                    topCutType: t.top_cut_type,
                    format: t.swiss_format,
                    winPct: win.pct,
                    deckId: t.game === 'tcg' ? t.deck_id : null,
                    me: { wins: rec.w, losses: rec.l, ties: rec.t },
                    gates: multi ? (shape?.gates ?? []) : undefined,
                    cutRule: shape?.cutRule,
                  })
                }
              >
                <CalcIcon className="size-3.5" /> Simular con abandonos
              </Button>
            )}
          </Card>
          {deck && shape && !over && (
            <Card className="mt-4" title="Con mis emparejamientos">
              <OwnMatchups deckId={deck.id} current={win.pct} onUse={win.set} />
            </Card>
          )}
        </aside>
      </div>

      {pdf && deck && <DecklistExport deck={deck} tournament={t} onClose={() => setPdf(false)} />}
      {deckPicture && deck && <DeckExport deck={deck} tournament={t} onClose={() => setDeckPicture(false)} />}
      {picture && <RunExport tournament={t} rounds={rounds} gates={gates} deck={deck} team={team} onClose={() => setPicture(false)} />}
      {editing && <TournamentForm tournament={t} defaultGame={t.game} onClose={() => setEditing(false)} />}
      {round && (
        <RoundModal
          key={round.row?.id ?? `${round.phase}-${round.number}`}
          tournament={t}
          team={team}
          phase={round.phase}
          number={round.number}
          round={round.row}
          onClose={() => setRound(null)}
          onSaved={(again) => {
            if (t.status === 'planned') void update('tournaments', t.id, { status: 'in_progress' })
            setRound(again ? { phase: round.phase, number: round.number + 1, row: null } : null)
          }}
        />
      )}
      {askCut && (
        <TopCutModal
          tournament={t}
          onClose={() => setAskCut(false)}
          onDone={async (patch) => {
            if (!(await update('tournaments', t.id, { ...patch, has_top_cut: true, made_top_cut: true }))) return
            toast('success', savedMessage(t.id, `Top Cut a ${FORMAT_LABEL[patch.top_cut_format]}`))
            setAskCut(false)
          }}
        />
      )}
      {finishing && <FinishModal tournament={t} onClose={() => setFinishing(false)} />}
      {confirming && (
        <Modal
          open
          onClose={() => setConfirming(false)}
          dirty={false}
          title="Eliminar torneo"
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirming(false)}>
                Cancelar
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  setConfirming(false)
                  onBack()
                  void remove('tournaments', t.id)
                }}
              >
                <Trash2 className="size-4" /> Eliminar
              </Button>
            </>
          }
        >
          <p className="text-sm">
            Se eliminará «{t.name}» y sus {rounds.length} rondas. No se puede deshacer.
          </p>
        </Modal>
      )}
    </>
  )
}

/** The advancement rule of a phase and where my points leave me. `remaining` = rounds of the phase still to play. */
function AdvanceNote({ phase, last, points, remaining }: { phase: PhaseSpan; last: boolean; points: number; remaining: number | null }) {
  const rule = phase.advance!
  const s = standing(rule, points)
  const missing = rule.points !== null ? rule.points - points : null
  const wins = missing !== null ? Math.ceil(missing / 3) : null
  const reachable = wins !== null && (remaining === null || wins <= remaining)
  return (
    <p className="border-t border-line px-4 py-2.5 text-xs text-muted">
      {last ? 'Al Top Cut' : 'A la siguiente fase'} pasan quienes tengan {ruleText(rule)}.{' '}
      {s === 'in' ? (
        <span className="font-medium text-emerald-700 dark:text-emerald-400">Con {points} puntos estás dentro.</span>
      ) : s === 'maybe' && missing !== null && missing <= 0 ? (
        <span className="font-medium">Tienes {points} puntos: entras si no hay más de {rule.max} por encima.</span>
      ) : remaining === 0 ? (
        <span className="font-medium">{s === 'out' ? `Te quedaste a ${missing} puntos.` : `Terminaste con ${points} puntos${rule.top ? `: entras solo si quedas en el top ${rule.top}` : ''}.`}</span>
      ) : wins !== null && reachable ? (
        <span>
          Llevas {points}: te faltan {missing} ({wins} {wins === 1 ? 'victoria' : 'victorias'}
          {remaining !== null && ` en ${remaining} ${remaining === 1 ? 'ronda' : 'rondas'}`}).
        </span>
      ) : wins !== null ? (
        <span className="font-medium">Ya no llegas a {rule.points} puntos{rule.top ? `: dependes de quedar en el top ${rule.top}` : ''}.</span>
      ) : (
        <span>Llevas {points} puntos.</span>
      )}
    </p>
  )
}

function TopCutModal({ tournament: t, onClose, onDone }: { tournament: Tournament; onClose: () => void; onDone: (p: { top_cut_format: MatchFormat; top_cut_size: number }) => Promise<void> }) {
  const { busy, run } = useSubmit()
  const [format, setFormat] = useState<MatchFormat | null>(t.top_cut_format)
  const [size, setSize] = useState(t.top_cut_size ?? 8)
  const dirty = useChanged(format, size)
  return (
    <Modal
      open
      onClose={onClose}
      dirty={dirty}
      title="Avanzar a Top Cut"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={!format || busy} onClick={() => format && void run(() => onDone({ top_cut_format: format, top_cut_size: size }))}>
            {busy ? 'Guardando…' : 'Continuar'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <TopCutFormatQuestion value={format} onChange={setFormat} swiss={t.swiss_format} category={t.category} />
        <Field label="Tamaño del Top Cut">
          <select className="field" value={size} onChange={(e) => setSize(Number(e.target.value))}>
            {CUT_SIZES.map((n) => (
              <option key={n} value={n}>
                Top {n}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </Modal>
  )
}

function FinishModal({ tournament: t, onClose }: { tournament: Tournament; onClose: () => void }) {
  const { update, savedMessage } = useData()
  const toast = useToast()
  const { busy, run, open: stillOpen } = useSubmit()
  const [placement, setPlacement] = useState(t.placement?.toString() ?? '')
  const [bracket, setBracket] = useState(t.placement_bracket ?? (t.placement ? bracketOf(t.placement) : null))
  const [cp, setCp] = useState(t.cp?.toString() ?? '')
  const [dropped, setDropped] = useState(t.status === 'dropped')
  const place = Number(placement) > 0 ? Math.floor(Number(placement)) : null
  const range = cpForPlacement(t.category, bracket, place, fieldSize(t))
  const auto = range && range.min === range.max ? range.min : null
  const dirty = useChanged(placement, bracket, cp, dropped)
  async function save() {
    const points = cp.trim() === '' ? auto : Math.max(0, Math.floor(Number(cp) || 0))
    if (!(await update('tournaments', t.id, { status: dropped ? 'dropped' : 'finished', placement_bracket: bracket, placement: place, cp: points }))) return
    toast('success', savedMessage(t.id, 'Torneo finalizado'))
    if (stillOpen()) onClose()
  }
  return (
    <Modal
      open
      onClose={onClose}
      dirty={dirty}
      title="Finalizar torneo"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={busy} onClick={() => void run(save)}>
            {busy ? 'Guardando…' : 'Guardar'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <PlacementFields
          bracket={bracket}
          position={placement}
          onChange={(b, p) => {
            setBracket(b)
            setPlacement(p)
          }}
        />
        <Field label="CP">
          <input className="field num" inputMode="numeric" value={cp} onChange={(e) => setCp(e.target.value)} placeholder={auto === null ? '—' : String(auto)} />
        </Field>
        {range && range.min !== range.max && (
          <p className="text-xs text-muted">
            Ese puesto abarca entre {range.min} y {range.max} CP: indica la posición exacta para calcularlos.
          </p>
        )}
        {auto !== null && <p className="text-xs text-muted">Según la tabla 2027 y {fieldSize(t)} inscritos corresponden {auto} CP. Si lo dejas vacío se guarda ese valor.</p>}
        <label className="flex min-h-9 items-center gap-2 text-sm pointer-coarse:min-h-11">
          <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={dropped} onChange={(e) => setDropped(e.target.checked)} /> Abandoné antes de terminar
        </label>
      </div>
    </Modal>
  )
}

