import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, RotateCcw, UserMinus } from 'lucide-react'
import { Card, cx } from '../../components/ui'
import { isMultiPhase, owpRuleOf, ruleText, swissPhases } from '../../lib/pokemon/phases'
import { gatesOf, type Gate, type SimConfig } from '../../lib/pokemon/simulate'
import { TieNote } from './TieNote'
import type { Ties } from '../birmingham/useMeta'
import type { TableFit } from '../../lib/pokemon/standings'
import { bracketChances, chances, placeSteps, outAtGate, phaseStart, projectedOwp, projectedWinPct, estimatedRival, recordRounds, recordsBefore, simulateField, tableFit } from '../../lib/pokemon/standings'
import { toMine } from '../../lib/pokemon/runSummary'
import { knownDrops, recordText, scored, shownResult } from '../../lib/pokemon/stats'
import { bracketLabel } from '../../lib/pokemon/structure'
import type { RivalRecord, Tournament, TournamentRound } from '../../lib/types'
import { useData } from '../../state/data'
import { DeckIcons, RESULT_STYLES, SpeciesSprite } from './parts'
import type { WinRate } from './useWinRate'

const pct1 = (v: number) => `${(v * 100).toLocaleString('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} %`
/** 0–100 % without pretending to more precision than a simulation has. */
const chance = (v: number) => (v <= 0 ? '0 %' : v < 0.01 ? '< 1 %' : v > 0.99 && v < 1 ? '> 99 %' : `${Math.round(v * 100)} %`)
/** Table of the round about to be played, noted before the round exists (only on this device). */
const nextTableKey = (tid: string) => `ph-next-table:${tid}`
export function readNextTable(tid: string, round: number): number | null {
  try {
    const v = JSON.parse(localStorage.getItem(nextTableKey(tid)) ?? 'null') as { round: number; table: number } | null
    return v && v.round === round ? v.table : null
  } catch {
    return null
  }
}
function saveNextTable(tid: string, round: number, table: number | null) {
  if (table) localStorage.setItem(nextTableKey(tid), JSON.stringify({ round, table }))
  else localStorage.removeItem(nextTableKey(tid))
}

// ------------------------------------------------------------------- rivals
export function RivalsCard({ tournament: t, rounds, gates }: { tournament: Tournament; rounds: TournamentRound[]; gates: Gate[] }) {
  const mine = useMemo(() => toMine(rounds), [rounds])
  const before = useMemo(() => recordsBefore(mine), [mine])
  const rule = owpRuleOf(t)
  const { owp, estimated, phase } = projectedOwp(mine, gates, rule)
  const split = rule.limitless && rule.starts.length > 1
  /** Limitless counts each phase on its own: a rival's record, my record before and the rounds are those of their phase. */
  const scope = (i: number) => {
    if (!rule.limitless) return { before: before[i], played: rounds.length, max: t.swiss_rounds ?? 30, gates, phase: 0 }
    const s = phaseStart(i, rule.starts)
    const end = rule.starts.find((x) => x > s) ?? t.swiss_rounds ?? 30
    return { before: recordsBefore(mine.slice(s, i + 1)).at(-1)!, played: Math.min(rounds.length, end) - s, max: end - s, gates: [], phase: rule.starts.indexOf(s) + 1 }
  }
  const noted = rounds.filter((r) => r.result !== 'bye' && r.opponent_record).length
  const total = rounds.filter((r) => r.result !== 'bye').length

  return (
    <Card
      title="Seguimiento de rivales"
      bodyClass="p-0"
      action={
        owp !== null && (
          <span className="text-xs text-muted" title={estimated ? `${estimated} rivales sin el récord al día: su resto de rondas se estima al 50 %` : 'Con el récord de todos tus rivales'}>
            Mi Op Win %{split ? ` (Fase ${phase})` : ''} <span className="num ml-1 text-sm font-semibold text-fg">{estimated ? '≈ ' : ''}{pct1(owp)}</span>
          </span>
        )
      }
    >
      <ul className="divide-y divide-line">
        {rounds.map((r, i) =>
          r.result === 'bye' ? null : (() => {
            const sc = scope(i)
            return (
              <RivalRow key={r.id} t={t} round={r} estimate={estimatedRival(sc.before, r.result)} played={sc.played} max={sc.max} gates={sc.gates} limitless={rule.limitless} phase={split ? sc.phase : 0} />
            )
          })(),
        )}
      </ul>
      <p className="border-t border-line px-4 py-2.5 text-xs text-muted">
        {noted} de {total} anotados. Apunta el récord <strong>completo</strong> de cada rival (incluida vuestra partida) y actualízalo tras cada ronda. Lo que no anotes se estima según el emparejamiento suizo, y las rondas que les falten, al 50 % (≈). {rule.limitless
          ? `Op Win % como Limitless (torneo online): solo cuentan las rondas de cada fase, el empate vale media victoria y el bye, una victoria; mínimo 25 %.${split ? ' En la Fase 2, apunta el récord del rival solo de esa fase.' : ''}`
          : 'Op Win %: victorias entre rondas, con mínimo 25 % y máximo 100 % (75 % si abandonó); los byes no cuentan.'}
      </p>
    </Card>
  )
}

function RivalRow({ t, round: r, estimate, played, max, gates, limitless, phase }: {
  t: Tournament
  round: TournamentRound
  estimate: RivalRecord
  /** Rounds of the rival's phase played so far (all of them outside Limitless). */
  played: number
  max: number
  gates: Gate[]
  limitless: boolean
  /** Phase of the round when each one counts on its own; 0 = not shown. */
  phase: number
}) {
  const { update } = useData()
  const saved = r.opponent_record ?? null
  const [rec, setRec] = useState<RivalRecord | null>(saved)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const dirty = useRef<RivalRecord | null | undefined>(undefined)

  // Another device changed it.
  const key = JSON.stringify(saved)
  useEffect(() => {
    if (dirty.current === undefined) setRec(JSON.parse(key) as RivalRecord | null)
  }, [key])

  // Several quick taps become one write; leaving the page sends what is left.
  const flush = useRef(() => {})
  flush.current = () => {
    clearTimeout(timer.current)
    if (dirty.current === undefined) return
    const value = dirty.current
    dirty.current = undefined
    void update('tournament_rounds', r.id, { opponent_record: value })
  }
  useEffect(() => () => flush.current(), [])
  function change(next: RivalRecord | null) {
    setRec(next)
    dirty.current = next
    clearTimeout(timer.current)
    timer.current = setTimeout(() => flush.current(), 500)
  }

  // Limitless counts each phase on its own: a record longer than the phase is the whole event, not usable.
  const whole = limitless && !!rec && recordRounds(rec) > max
  const use = whole ? null : rec
  const shown = use ?? estimate
  const count = recordRounds(shown)
  // Out at a phase cut: that opponent has no more rounds to note.
  const behind = use && !use.dropped && !outAtGate(use, gates) ? played - count : 0
  const step = (k: 'w' | 'l' | 't', d: number) => {
    const v = shown[k] + d
    if (v < 0 || (d > 0 && count >= max)) return
    change({ ...shown, [k]: v, bye: shown.bye && (k !== 'w' || v > 0) })
  }
  const shownAs = shownResult(r)
  const st = RESULT_STYLES[shownAs]
  const name = r.opponent_name || (t.game === 'tcg' ? r.opponent_deck_name : '') || 'Rival'
  const label = `ronda ${r.number}`

  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="num w-7 shrink-0 text-xs text-muted" title={phase ? `Récord en la Fase ${phase}` : undefined}>
          R{r.number}
          {phase > 1 && <span className="block text-[10px] text-faint">F{phase}</span>}
        </span>
        <span className={cx('grid size-7 shrink-0 place-items-center rounded-lg border text-xs font-bold', st.cls)} title={`Mi resultado: ${st.label}`}>
          {st.short}
        </span>
        <span className="flex min-w-0 flex-1 basis-28 items-center gap-2">
          {shownAs === 'no_show' || shownAs === 'id' ? (
            <span className="shrink-0 text-xs text-muted">{st.label}</span>
          ) : t.game === 'tcg' ? (
            <DeckIcons icons={r.opponent_icons} size={28} label={r.opponent_deck_name || 'Mazo sin identificar'} />
          ) : (
            <span className="flex -space-x-2">
              {r.opponent_pokemon.slice(0, 3).map((m, i) => (
                <SpeciesSprite key={i} species={m.species} size={26} />
              ))}
            </span>
          )}
          <span className="truncate text-sm">{name}</span>
        </span>
        <span className="text-right">
          <span className={cx('num block text-sm font-semibold', !use && 'text-muted')}>
            {use ? '' : '≈ '}
            {recordText(shown)}
          </span>
          <span className="num block text-[11px] text-muted">{pct1(projectedWinPct(shown, played, gates, limitless))}</span>
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:gap-2 sm:pl-10">
        <Stepper label={`Victorias del rival de la ${label}`} short="V" value={shown.w} faint={!use} onStep={(d) => step('w', d)} />
        <Stepper label={`Derrotas del rival de la ${label}`} short="D" value={shown.l} faint={!use} onStep={(d) => step('l', d)} />
        {(t.game === 'tcg' || shown.t > 0) && <Stepper label={`Empates del rival de la ${label}`} short="E" value={shown.t} faint={!use} onStep={(d) => step('t', d)} />}
        {rec ? (
          <>
            <Chip on={rec.dropped} onClick={() => change({ ...rec, dropped: !rec.dropped })}>
              <UserMinus className="size-3.5" /> Abandonó
            </Chip>
            {(rec.w > 0 || rec.bye) && (
              <Chip on={rec.bye} onClick={() => change({ ...rec, bye: !rec.bye })}>
                Tuvo bye
              </Chip>
            )}
            <button type="button" aria-label={`Borrar el récord del rival de la ${label}`} title="Volver a estimar" onClick={() => change(null)} className="grid size-9 place-items-center rounded-lg text-faint hover:bg-surface-2 hover:text-fg pointer-coarse:size-11">
              <RotateCcw className="size-3.5" />
            </button>
          </>
        ) : (
          <Chip on={false} onClick={() => change({ ...estimate })}>
            <Check className="size-3.5" /> Es correcto
          </Chip>
        )}
      </div>
      {whole && (
        <p className="mt-1.5 text-xs text-amber-800 sm:pl-10 dark:text-amber-300">
          Tenías {recordText(rec!)} ({recordRounds(rec!)} rondas), pero esta fase tiene {max}: Limitless solo cuenta su récord {phase ? `en la Fase ${phase}` : 'en esta fase'}. Mientras, se estima; ajústalo con los botones.
        </p>
      )}
      {behind > 0 && (
        <p className="mt-1.5 text-xs text-amber-800 sm:pl-10 dark:text-amber-300">
          {behind === 1 ? 'Falta una ronda por anotar' : `Faltan ${behind} rondas por anotar`}: se simula{behind > 1 && 'n'}.
        </p>
      )}
    </li>
  )
}

function Stepper({ label, short, value, faint, onStep }: { label: string; short: string; value: number; faint: boolean; onStep: (d: 1 | -1) => void }) {
  return (
    <div className="flex items-center rounded-lg border border-line bg-surface-2" role="group" aria-label={label}>
      <button type="button" aria-label={`Quitar: ${label}`} disabled={value <= 0} onClick={() => onStep(-1)} className="grid h-9 w-8 place-items-center rounded-l-lg sm:w-9 hover:bg-line disabled:opacity-30 pointer-coarse:h-11">
        −
      </button>
      <span className={cx('num min-w-7 text-center sm:min-w-9 text-sm', faint ? 'text-muted' : 'font-semibold')} aria-live="polite">
        {value}
        {short}
      </span>
      <button type="button" aria-label={`Añadir: ${label}`} onClick={() => onStep(1)} className="grid h-9 w-8 place-items-center rounded-r-lg sm:w-9 hover:bg-line pointer-coarse:h-11">
        +
      </button>
    </div>
  )
}

const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={cx('inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium pointer-coarse:min-h-11', on ? 'border-accent bg-accent/10' : 'border-line text-muted hover:text-fg')}>
    {children}
  </button>
)

// ------------------------------------------------------------------ chances

/** Drops noted at the end of each round played, saved with the tournament. */
function DropsByRound({ tournament: t, played }: { tournament: Tournament; played: number }) {
  const { update } = useData()
  const saved = t.round_drops ?? []
  const [text, setText] = useState<string[]>(() => saved.map((d) => (d === null ? '' : String(d))))
  if (!played) return <p className="mt-4 text-xs text-muted">Al acabar cada ronda podrás apuntar cuántos jugadores han abandonado.</p>
  const commit = () => {
    const list = text.slice(0, Math.max(played, saved.length)).map((v) => (v.trim() === '' || !Number.isFinite(Number(v)) ? null : Math.max(0, Math.floor(Number(v)))))
    while (list.length && list[list.length - 1] === null) list.pop()
    if (JSON.stringify(list) !== JSON.stringify(saved)) void update('tournaments', t.id, { round_drops: list })
  }
  const total = knownDrops(saved).reduce((a, b) => a + b, 0)
  return (
    <fieldset className="mt-4">
      <legend className="label">Abandonos al acabar cada ronda</legend>
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: played }, (_, i) => (
          <label key={i} className="block">
            <span className="block text-[11px] text-muted">R{i + 1}</span>
            <input
              className="field num h-9 px-2 pointer-coarse:h-11"
              inputMode="numeric"
              value={text[i] ?? ''}
              placeholder="—"
              aria-label={`Abandonos tras la ronda ${i + 1}`}
              onChange={(e) => {
                const v = e.target.value
                setText((x) => Array.from({ length: Math.max(x.length, i + 1) }, (_, j) => (j === i ? v : (x[j] ?? ''))))
              }}
              onBlur={commit}
            />
          </label>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-muted">
        {total ? `${total} abandonos en total. ` : ''}Una ronda en blanco cuenta como 0. Se guarda al salir de la casilla.
      </p>
    </fieldset>
  )
}

export function ChancesCard({ tournament: t, cfg, swiss, cut, win, ties }: { tournament: Tournament; cfg: SimConfig; swiss: TournamentRound[]; cut: TournamentRound[]; win: WinRate; ties: Ties }) {
  const winPct = win.pct
  const played = swiss.length
  const left = Math.max(0, cfg.rounds - played)
  const inBracket = t.made_top_cut || cut.length > 0
  // Places to show: the top cut and each round of its bracket (Top 16 → 16, 8, 4, 2).
  const ks = useMemo(() => placeSteps(cfg.topCut), [cfg.topCut])
  // In the bracket the cut is already reached: only its rounds are left.
  const bracketKs = useMemo(() => {
    const steps = placeSteps(t.top_cut_size ?? 8)
    return steps.length > 1 ? steps.slice(1) : steps
  }, [t.top_cut_size])

  // Field: only depends on the event (players, late registrations, drops), not on my results.
  const deferredCfg = useDeferredValue(cfg)
  const field = useMemo(() => (inBracket ? null : simulateField(deferredCfg)), [deferredCfg, inBracket])
  const mine = useMemo(() => toMine(swiss.slice(0, cfg.rounds)), [swiss, cfg.rounds])
  const deferredMine = useDeferredValue(mine)
  const deferredWin = useDeferredValue(winPct)
  // Tables: the ones noted in each round, plus the one of the round about to start.
  const [nextTable, setNextTable] = useState(() => String(readNextTable(t.id, played + 1) ?? ''))
  useEffect(() => setNextTable(String(readNextTable(t.id, played + 1) ?? '')), [t.id, played])
  const tables = useMemo(() => {
    const list: (number | null)[] = Array.from({ length: Math.min(cfg.rounds, played + 1) }, () => null)
    for (const r of swiss) if (r.number <= cfg.rounds && r.table_number) list[r.number - 1] = r.table_number
    const n = Number(nextTable)
    if (left > 0 && n >= 1) list[played] = n
    return list
  }, [swiss, cfg.rounds, played, left, nextTable])
  const points = useMemo(() => {
    let acc = 0
    return [0, ...mine.map((r) => (acc += scored(r.result) === 'win' ? 3 : r.result === 'tie' ? 1 : 0))]
  }, [mine])
  const deferredTables = useDeferredValue(tables)
  const fit = useMemo(() => (field ? tableFit(field, deferredTables, points) : null), [field, deferredTables, points])
  const res = useMemo(
    () => (field ? chances(deferredCfg, field, deferredMine, { winRate: deferredWin / 100, ks, draws: 8000, topCutType: t.top_cut_type, weights: fit?.used.length ? fit.weights : undefined }) : null),
    [field, deferredCfg, deferredMine, deferredWin, t.top_cut_type, fit, ks],
  )
  // What each result of the next round would leave me with.
  const next = useMemo(() => {
    if (!field || !res || deferredMine.length >= deferredCfg.rounds) return null
    const n = deferredMine.length
    // At the end of a phase still undecided there may be no next round.
    if (gatesOf(deferredCfg).some((g, i) => g.round === n && res.gates[i].pass < 1)) return null
    const gi = gatesOf(deferredCfg).findIndex((g) => n < g.round)
    const of = (result: 'win' | 'loss' | 'tie') => {
      const c = chances(deferredCfg, field, [...deferredMine, { result, rival: null }], { winRate: deferredWin / 100, ks, topCutType: t.top_cut_type, weights: fit?.used.length ? fit.weights : undefined })
      return { pass: gi >= 0 ? c.gates[gi].pass : null, goal: c.cut ?? c.final.get(ks[0])! }
    }
    return { round: n + 1, phase: gi + 2, win: of('win'), id: t.game === 'tcg' ? of('tie') : null, loss: of('loss') }
  }, [field, res, deferredCfg, deferredMine, deferredWin, t.top_cut_type, t.game, fit, ks])
  const bracket = useMemo(() => (inBracket ? bracketChances(t.top_cut_size ?? 8, cut.map((r) => r.result), winPct / 100, bracketKs) : null), [inBracket, t.top_cut_size, cut, winPct, bracketKs])

  if (bracket) {
    return (
      <>
        <Rows rows={bracketKs.map((k) => ({ label: k === 2 ? 'Top 2 (final)' : `Top ${k}`, value: bracket.get(k)! }))} />
        <WinSlider win={win} label="Probabilidad de ganar cada eliminatoria" game={t.game} />
        <p className="mt-3 text-xs text-muted">Ya estás en el Top Cut: solo cuenta el cuadro.</p>
      </>
    )
  }
  if (!res) return null
  const bestCut = cfg.topCut > 0
  const rank = (n: number) => (Number.isFinite(n) ? `${n}.º` : 'fuera')
  // The next phase cut still to be decided: first it matters to get through, then the top cut.
  const gates = gatesOf(cfg)
  const gi = gates.findIndex((g, i) => res.gates[i] && (played < g.round || (played === g.round && res.gates[i].pass < 1)))
  const gate = gi >= 0 ? { ...gates[gi], ...res.gates[gi] } : null
  const stage = { rank: gate ? gate.rank : res.rank, owp: gate ? gate.owp : res.owp, left: gate ? Math.max(0, gate.round - played) : left }
  const cutName = `Top ${cfg.topCut || 8}`

  return (
    <>
      {gate && (
        <>
          <div className="text-center" aria-live="polite">
            <div className="num text-4xl font-semibold">{chance(gate.pass)}</div>
            <p className="mt-0.5 text-xs text-muted">
              de pasar a la Fase {gi + 2}: {ruleText(gate.rule)}
            </p>
          </div>
          {bestCut && (
            <dl className="mt-4 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-lg border border-line bg-surface-2 p-2">
                <dt className="text-xs text-muted">{cutName} si pasas</dt>
                {/* Too few simulated tournaments got through to say anything. */}
                <dd className="num mt-0.5 text-lg font-semibold">{gate.pass * res.draws >= 40 ? chance((res.cut ?? 0) / gate.pass) : '—'}</dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-2">
                <dt className="text-xs text-muted">{cutName} desde ahora</dt>
                <dd className="num mt-0.5 text-lg font-semibold">{chance(res.cut ?? 0)}</dd>
              </div>
            </dl>
          )}
        </>
      )}
      {bestCut && !gate && (
        <div className="text-center" aria-live="polite">
          <div className="num text-4xl font-semibold">{chance(res.cut ?? 0)}</div>
          <p className="mt-0.5 text-xs text-muted">
            {cfg.cutRule ? (
              <>
                de entrar en el {cutName}: {ruleText(cfg.cutRule)}
              </>
            ) : (
              <>
                de entrar en el Top Cut ({cutName}
                {t.top_cut_type === 'asymmetric' && ' asimétrico'})
              </>
            )}
          </p>
        </div>
      )}
      {/* With a top cut the final place is decided in the bracket: during the Swiss only the cut matters. */}
      {!bestCut && (
        <div className={cx(gate && 'mt-4')}>
          <div className="eyebrow mb-1">Puesto final del torneo</div>
          <Rows rows={ks.map((k) => ({ label: k === 2 ? `Top 2 (${bracketLabel(2).toLowerCase()})` : `Top ${k}`, value: res.final.get(k)! }))} />
        </div>
      )}
      {bestCut && !gate && (
        <div className="mt-4">
          <div className="eyebrow mb-1">Clasificación tras el suizo</div>
          <Rows rows={ks.map((k) => ({ label: `Entre los ${k} primeros`, value: res.swiss.get(k)! }))} />
        </div>
      )}
      <dl className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm">
        {stage.rank && (
          <div className="flex justify-between gap-3">
            <dt className="text-muted">{gate ? `Puesto tras la Fase ${gi + 1}` : `Puesto más probable${left > 0 ? ' al acabar' : ''}`}</dt>
            <dd className="num text-right font-medium whitespace-nowrap">
              {rank(stage.rank[1])}
              {stage.rank[0] !== stage.rank[2] && (
                <span className="ml-1 text-xs font-normal text-muted">
                  ({rank(stage.rank[0])}–{rank(stage.rank[2])})
                </span>
              )}
            </dd>
          </div>
        )}
        {stage.owp !== null && (
          <div className="flex justify-between gap-3">
            <dt className="text-muted">{gate ? `Op Win % tras la Fase ${gi + 1}` : 'Op Win % final esperado'}</dt>
            <dd className="num font-medium whitespace-nowrap">{pct1(stage.owp)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{gate ? `Rondas restantes de la Fase ${gi + 1}` : 'Rondas suizas restantes'}</dt>
          <dd className="num font-medium">{stage.left}</dd>
        </div>
      </dl>
      {next && <NextRound {...next} goal={cutName} winRate={deferredWin / 100} tieRate={deferredCfg.tieRate} />}
      <WinSlider win={win} label={`Probabilidad de ganar cada ronda${cfg.tieRate ? ' (si no hay empate)' : ''}`} game={t.game} />
      {ties.source && <TieNote ties={ties} className="mt-1 text-xs text-muted" />}
      {left > 0 && (
        <label className="mt-4 flex items-center gap-3">
          <span className="label mb-0 shrink-0">Mesa en la ronda {played + 1}</span>
          <input
            className="field num h-9 w-24 px-2 pointer-coarse:h-11"
            inputMode="numeric"
            value={nextTable}
            placeholder="—"
            aria-label={`Mesa en la ronda ${played + 1}`}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, '').slice(0, 4)
              setNextTable(v)
              saveNextTable(t.id, played + 1, Number(v) >= 1 ? Number(v) : null)
            }}
          />
        </label>
      )}
      <TableNote fit={fit} tables={tables} points={points} />
      {gates.map((g, i) => played >= g.round && isMultiPhase(t) && <WentOn key={g.round} tournament={t} round={g.round} next={i + 2} />)}
      <DropsByRound tournament={t} played={Math.min(played, cfg.rounds)} />
      <p className="mt-3 text-xs text-muted">Simulación con desempate por Op Win %. No conoce los resultados del resto de mesas, así que es una estimación. La mesa dice cuántos van por delante, no tu desempate: dentro de tu puntuación el orden de mesas es aleatorio.</p>
    </>
  )
}

/** What the tables told the simulation, in plain words. */
function TableNote({ fit, tables, points }: { fit: TableFit | null; tables: readonly (number | null)[]; points: readonly number[] }) {
  if (!fit) return null
  const noted = tables.flatMap((tb, i) => (tb ? [i + 1] : []))
  if (!noted.length) return <p className="mt-1.5 text-xs text-muted">Apunta la mesa de cada ronda (o la de la siguiente aquí) y el cálculo se ajusta a cuántos jugadores van por delante de ti.</p>
  if (fit.mismatch) return <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400">Las mesas apuntadas no encajan con los jugadores, rondas y abandonos del torneo: revisa esos datos. De momento no se usan.</p>
  const last = fit.used[fit.used.length - 1]
  const tb = tables[last - 1]!
  return (
    <p className="mt-1.5 text-xs text-muted">
      Ajustado con la mesa de {fit.used.length === 1 ? 'la ronda' : 'las rondas'} {fit.used.join(', ')}. En la ronda {last}, mesa {tb}: {tb === 1 ? 'nadie tenía más puntos que tú' : `unos ${2 * (tb - 1)} jugadores tenían ${points[last - 1]} puntos o más`}.
      {fit.ess < 20 && ' Es una mesa poco habitual para tu récord: el resultado es menos fiable.'}
    </p>
  )
}

function Rows({ rows }: { rows: { label: string; value: number }[] }) {
  return (
    <ul className="space-y-1">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,1fr)_72px_52px] items-center gap-2 text-sm">
          <span className="truncate">{r.label}</span>
          <span className="block h-1.5 rounded-full bg-line" aria-hidden>
            <span className="block h-full rounded-full bg-sky-500" style={{ width: `${r.value * 100}%` }} />
          </span>
          <span className="num text-right font-semibold">{chance(r.value)}</span>
        </li>
      ))}
    </ul>
  )
}

function WinSlider({ win, label, game }: { win: WinRate; label: string; game: Tournament['game'] }) {
  const { auto } = win
  const own = auto.raw === null ? null : `Tu registro con este ${game === 'tcg' ? 'mazo' : 'equipo'}: ${auto.raw} % en ${auto.n} ${auto.n === 1 ? 'partida' : 'partidas'}`
  return (
    <div className="mt-4">
      <label className="block">
        <span className="label">
          {label}: <span className="num">{win.pct} %</span>
        </span>
        <input type="range" className="w-full" min={10} max={90} step={1} value={win.pct} onChange={(e) => win.set(Number(e.target.value))} />
      </label>
      <p className="mt-1 text-xs text-muted">
        {own ? `${own}${auto.raw !== auto.pct ? ` (se usa ${auto.pct} %, acercado al 50 % según las partidas que llevas)` : ''}.` : `Sin partidas con este ${game === 'tcg' ? 'mazo' : 'equipo'}: se parte del 50 %.`}
        {win.custom && win.pct !== auto.pct && (
          <>
            {' '}
            <button type="button" className="font-medium text-accent hover:underline pointer-coarse:min-h-11" onClick={() => win.set(null)}>
              Volver al {auto.pct} %
            </button>
          </>
        )}
      </p>
    </div>
  )
}

interface Outcome {
  pass: number | null
  goal: number
}
/** Win, intentional draw or loss in the next round: what each one leaves me with. */
function NextRound({ round, phase, win, id, loss, goal, winRate, tieRate }: { round: number; phase: number; win: Outcome; id: Outcome | null; loss: Outcome; goal: string; winRate: number; tieRate: number }) {
  const rows: [string, Outcome][] = [['Si gano', win], ...(id ? [['Si hacemos ID', id] as [string, Outcome]] : []), ['Si pierdo', loss]]
  // Playing it out can end in a tie too, which leaves the same as an ID.
  const play = (k: (o: Outcome) => number) => (id ? tieRate * k(id) : 0) + (1 - (id ? tieRate : 0)) * (winRate * k(win) + (1 - winRate) * k(loss))
  const top = play((o) => o.goal)
  /** Within two points the simulation cannot tell them apart. */
  const better = (a: number, b: number) => (Math.abs(a - b) < 0.02 ? 0 : Math.sign(a - b))
  let advice = ''
  if (id) {
    const onGoal = better(id.goal, top)
    const onPass = id.pass === null ? 0 : better(id.pass, play((o) => o.pass ?? 0))
    const flat = Math.max(win.goal, id.goal, loss.goal) - Math.min(win.goal, id.goal, loss.goal) < 0.02
    advice =
      onPass * onGoal < 0
        ? onPass > 0
          ? `El ID te da más opciones de pasar de fase; jugar, más de ${goal} (${chance(top)} de media).`
          : `Jugar te da más opciones de pasar de fase; el ID, más de ${goal}.`
        : onGoal || onPass
          ? (onGoal || onPass) > 0
            ? `Mejor el ID: jugar deja ${onGoal ? `un ${chance(top)} de ${goal}` : `un ${chance(play((o) => o.pass ?? 0))} de pasar`} de media.`
            : `Mejor jugar: ${onGoal ? `${chance(top)} de ${goal}` : `${chance(play((o) => o.pass ?? 0))} de pasar`} de media.`
          : flat
            ? 'Esta ronda apenas cambia tus opciones.'
            : `Jugar y hacer ID salen parecidos (${chance(top)} de ${goal} de media jugando).`
  }
  return (
    <div className="mt-4 border-t border-line pt-3">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-muted">
            <th className="pb-1 text-left font-medium">Ronda {round}</th>
            {win.pass !== null && <th className="pb-1 text-right font-medium">Fase {phase}</th>}
            <th className="pb-1 text-right font-medium">{goal}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, o]) => (
            <tr key={label}>
              <td className="py-0.5">{label}</td>
              {o.pass !== null && <td className="num py-0.5 text-right font-semibold">{chance(o.pass)}</td>}
              <td className="num py-0.5 text-right font-semibold">{chance(o.goal)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {advice && <p className="mt-1.5 text-xs font-medium">{advice}</p>}
    </div>
  )
}

/** How many players really went on after a phase: from then on the field has that size. */
function WentOn({ tournament: t, round, next }: { tournament: Tournament; round: number; next: number }) {
  const { update } = useData()
  const index = swissPhases(t).findIndex((p) => p.to === round)
  const saved = t.swiss_phases[index]?.advanced ?? null
  const [text, setText] = useState(saved ? String(saved) : '')
  useEffect(() => setText(saved ? String(saved) : ''), [saved])
  const commit = () => {
    const n = Number(text) >= 1 ? Math.floor(Number(text)) : null
    if (n !== saved) void update('tournaments', t.id, { swiss_phases: t.swiss_phases.map((p, i) => (i === index ? { ...p, advanced: n } : p)) })
  }
  return (
    <div className="mt-4">
      <label className="flex items-center gap-3">
        <span className="label mb-0">Jugadores en la Fase {next}</span>
        <input
          className="field num h-9 w-24 shrink-0 px-2 pointer-coarse:h-11"
          inputMode="numeric"
          value={text}
          placeholder="—"
          onChange={(e) => setText(e.target.value.replace(/\D/g, '').slice(0, 4))}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
        />
      </label>
      <p className="mt-1.5 text-xs text-muted">{saved ? 'El cálculo usa ese número.' : 'Apunta cuántos han pasado y el cálculo deja de estimarlo.'}</p>
    </div>
  )
}
