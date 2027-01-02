import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Flag, Pause, Play, Trash2, Upload } from 'lucide-react'
import { Badge, Button, Card, cx } from '../../components/ui'
import { parseDeck } from '../../lib/pokemon/deck'
import { DEFAULT_PLAYER, parseLog, type Mon } from '../../lib/pokemon/ptcgl'
import type { PtcglReplay, ReplayNote } from '../../lib/types'
import { useSubmit } from '../../lib/useSubmit'
import { useData } from '../../state/data'
import { META } from '../pokemon/data'
import { DeckIcons, RESULT_STYLES } from '../pokemon/parts'
import { RivalListView } from '../pokemon/RoundLogs'
import { cutRoundLabel } from '../../lib/pokemon/structure'
import { ActionFeed, CardZoom, DiscardView, NOTE_KINDS, Playmat, Scoreboard, TurnStrip } from './Board'
import { artFor, useCardArt } from './cardArt'
import { useBirmingham } from './context'

/** Board-by-board replays of the TCG Live logs pasted when registering a game, with coaching notes. */
export function ReplayPanel({ onRegister }: { onRegister: () => void }) {
  const { data } = useData()
  const replays = data.ptcgl_replays
  const [openId, setOpenId] = useState<string>(() => replays[0]?.id ?? '')
  const open = replays.find((r) => r.id === openId) ?? replays[0] ?? null
  if (!replays.length)
    return (
      <Card>
        <div className="flex flex-col items-center gap-3 py-6 text-center text-sm text-muted">
          <p>Aún no hay logs. Pega el Game Log de TCG Live al registrar una partida o una ronda de torneo: aquí podrás revisarla tablero a tablero.</p>
          <Button variant="primary" onClick={onRegister}>
            <Upload className="size-4" /> Registrar partida
          </Button>
        </div>
      </Card>
    )
  return (
    <div className="space-y-3">
      {/* The board gets the full width: games are picked from a strip on top. */}
      <ul className="scrollbar-none flex gap-2 overflow-x-auto pb-1" aria-label={`Partidas con log (${replays.length})`}>
        {replays.map((r) => (
          <ReplayRow key={r.id} r={r} active={open?.id === r.id} onOpen={() => setOpenId(r.id)} />
        ))}
      </ul>
      {open && <Player key={open.id} replay={open} />}
    </div>
  )
}

function ReplayRow({ r, active, onOpen }: { r: PtcglReplay; active: boolean; onOpen: () => void }) {
  const { data, remove } = useData()
  const { meta } = useBirmingham()
  const arch = meta.decks.find((d) => d.id === r.archetype)
  const where = roundLabel(data, r)
  return (
    <li className={cx('flex w-64 shrink-0 items-center gap-2 rounded-xl border px-3 py-2', active ? 'border-accent bg-accent/10' : 'border-line bg-surface')}>
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-2 text-left pointer-coarse:min-h-11">
        {r.result ? <span className={cx('grid size-7 shrink-0 place-items-center rounded-lg border text-xs font-bold', RESULT_STYLES[r.result].cls)}>{RESULT_STYLES[r.result].short}</span> : <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-line text-xs text-faint">?</span>}
        {arch && <DeckIcons icons={arch.icons} size={20} />}
        <span className="min-w-0">
          <span className="block truncate text-sm">vs {r.opponent}</span>
          <span className="block truncate text-[11px] text-faint">
            {where ? `${where} · ` : ''}
            {arch?.name ?? 'Arquetipo sin detectar'} · {r.date.slice(8)}/{r.date.slice(5, 7)}
            {r.went_first !== null ? ` · ${r.went_first ? '1.º' : '2.º'}` : ''}
          </span>
        </span>
      </button>
      <button type="button" aria-label="Borrar log" className="grid size-8 place-items-center rounded-lg text-faint hover:text-rose-600 pointer-coarse:size-11" onClick={() => void remove('ptcgl_replays', r.id)}>
        <Trash2 className="size-4" />
      </button>
    </li>
  )
}

/** "Liga Cup · R3 · P2" for a log played in a tournament round. */
function roundLabel(data: ReturnType<typeof useData>['data'], r: PtcglReplay): string {
  const round = r.round_id ? data.tournament_rounds.find((x) => x.id === r.round_id) : null
  if (!round) return ''
  const t = data.tournaments.find((x) => x.id === round.tournament_id)
  const games = data.ptcgl_replays.filter((x) => x.round_id === round.id).sort((a, b) => a.created_at.localeCompare(b.created_at))
  const n = games.length > 1 ? ` · P${games.findIndex((x) => x.id === r.id) + 1}` : ''
  return `${t?.name ?? 'Torneo'} · ${round.phase === 'swiss' ? `R${round.number}` : cutRoundLabel(t?.top_cut_size ?? null, round.number)}${n}`
}

// ---------------------------------------------------------------- player
const SPEEDS = [0.5, 1, 2, 4]

function Player({ replay }: { replay: PtcglReplay }) {
  const { data, update } = useData()
  const { meta } = useBirmingham()
  const game = useMemo(() => parseLog(replay.log_text, replay.player || DEFAULT_PLAYER), [replay.log_text, replay.player])
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [zoom, setZoom] = useState<{ name: string; mon?: Mon } | null>(null)
  const [discard, setDiscard] = useState<'me' | 'opp' | null>(null)
  const [noteKind, setNoteKind] = useState<ReplayNote['kind']>('key')
  const [noteText, setNoteText] = useState('')
  const last = game.steps.length - 1
  const step = game.steps[Math.min(i, last)]
  const arch = meta.decks.find((d) => d.id === replay.archetype)
  const myDeck = data.tcg_decks.find((d) => d.id === replay.deck_id) ?? null
  const notesHere = replay.annotations.filter((a) => a.step === i)

  // Every card that shows up, for the art (basic Energy is drawn as a coloured pip).
  // The rival's published list (online tournaments): exact prints for the art and cards still unseen.
  const rivalList = (replay.round_id && data.tournament_rounds.find((r) => r.id === replay.round_id)?.opponent_list) || ''
  const list = useMemo(() => [...(myDeck ? parseDeck(myDeck.list_text, META.aceSpecs).cards : []), ...(rivalList ? parseDeck(rivalList, META.aceSpecs).cards : [])], [myDeck, rivalList])
  const names = useMemo(() => {
    const out = new Set<string>()
    for (const st of game.steps)
      for (const sd of [st.board.me, st.board.opp]) {
        for (const m of [sd.active, ...sd.bench]) if (m) [m.name, ...m.under, ...m.tools].forEach((n) => out.add(n))
        sd.hand.forEach((n) => out.add(n))
        sd.discard.forEach((n) => out.add(n))
        if (st.board.stadium) out.add(st.board.stadium)
      }
    return [...out].filter((n) => !/^Basic .+ Energy$/i.test(n))
  }, [game])
  const arts = useCardArt(names, list)

  const go = useCallback((n: number) => setI(Math.max(0, Math.min(last, n))), [last])
  const prevTurn = () => {
    const t = game.turns[step.turn]
    go(i > t.first ? t.first : (game.turns[step.turn - 1]?.first ?? 0))
  }
  const nextTurn = () => go(game.turns[step.turn + 1]?.first ?? last)

  useEffect(() => {
    if (!playing) return
    if (i >= last) {
      setPlaying(false)
      return
    }
    const t = setTimeout(() => go(i + 1), 1100 / speed)
    return () => clearTimeout(t)
  }, [playing, i, last, speed, go])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select,[role="dialog"]')) return
      if (e.key === 'ArrowRight') (e.shiftKey ? nextTurn : () => go(i + 1))()
      else if (e.key === 'ArrowLeft') (e.shiftKey ? prevTurn : () => go(i - 1))()
      else if (e.key === ' ') {
        e.preventDefault()
        setPlaying((p) => !p)
      } else return
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const { busy, run } = useSubmit()
  async function addNote() {
    const note: ReplayNote = { step: i, kind: noteKind, note: noteText.trim() }
    if (await update('ptcgl_replays', replay.id, { annotations: [...replay.annotations, note].sort((a, b) => a.step - b.step) })) setNoteText('')
  }
  const removeNote = (k: number) => void update('ptcgl_replays', replay.id, { annotations: replay.annotations.filter((_, j) => j !== k) })

  if (!step) return <Card>El log está vacío.</Card>
  return (
    <div className="min-w-0 space-y-3">
      <Scoreboard
        game={game}
        step={step}
        myIcons={myDeck ? <DeckIcons icons={myDeck.icons} size={30} /> : null}
        oppIcons={arch ? <DeckIcons icons={arch.icons} size={30} /> : null}
        result={
          <span className="flex flex-wrap justify-center gap-1">
            {game.wentFirst !== null && <Badge className="border-white/20 text-white/80">{game.wentFirst ? '1.º' : '2.º'}</Badge>}
            {replay.result && i === last && <Badge className={RESULT_STYLES[replay.result].cls}>{RESULT_STYLES[replay.result].label}</Badge>}
          </span>
        }
      />
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-2">
          <Playmat game={game} step={step} arts={arts} onZoom={(name, mon) => setZoom({ name, mon })} onDiscard={setDiscard} />
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-surface p-2">
            <Button size="sm" variant="ghost" aria-label="Turno anterior (Mayús + ←)" title="Turno anterior (Mayús + ←)" onClick={prevTurn}>
              <ChevronsLeft className="size-4" />
            </Button>
            <Button size="sm" variant="ghost" aria-label="Acción anterior (←)" title="Acción anterior (←)" onClick={() => go(i - 1)}>
              <ChevronLeft className="size-4" />
            </Button>
            <Button size="sm" variant="primary" aria-label={playing ? 'Pausa (espacio)' : 'Reproducir (espacio)'} title={playing ? 'Pausa (espacio)' : 'Reproducir (espacio)'} onClick={() => (i >= last ? (go(0), setPlaying(true)) : setPlaying((p) => !p))}>
              {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            </Button>
            <Button size="sm" variant="ghost" aria-label="Siguiente acción (→)" title="Siguiente acción (→)" onClick={() => go(i + 1)}>
              <ChevronRight className="size-4" />
            </Button>
            <Button size="sm" variant="ghost" aria-label="Siguiente turno (Mayús + →)" title="Siguiente turno (Mayús + →)" onClick={nextTurn}>
              <ChevronsRight className="size-4" />
            </Button>
            <div className="relative order-first mx-1 mb-2 w-full sm:order-none sm:mx-2 sm:mb-0 sm:w-auto sm:flex-1">
              <input type="range" min={0} max={last} value={i} onChange={(e) => go(Number(e.target.value))} aria-label="Línea de tiempo" className="w-full accent-[var(--module)]" />
              <div className="pointer-events-none absolute inset-x-1.5 -bottom-1 h-1.5">
                {game.turns.slice(1).map((t) => (
                  <span key={t.index} className={cx('absolute h-1.5 w-px', t.who === 'me' ? 'bg-sky-500' : 'bg-rose-400')} style={{ left: `${(t.first / Math.max(1, last)) * 100}%` }} />
                ))}
                {replay.annotations.map((a, k) => (
                  <span key={k} className={cx('absolute -top-4 size-2 -translate-x-1 rounded-full', NOTE_KINDS.find((n) => n.value === a.kind)?.cls)} style={{ left: `${(a.step / Math.max(1, last)) * 100}%` }} />
                ))}
              </div>
            </div>
            <select className="field ml-auto h-8 w-16 px-1 text-xs sm:ml-0 pointer-coarse:h-11" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Velocidad">
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
            <span className="num w-14 text-right text-xs text-muted">
              {i + 1}/{last + 1}
            </span>
          </div>
          <TurnStrip game={game} current={step.turn} onGo={go} />
        </div>
        <Card title="Registro" bodyClass="p-0">
          <ActionFeed game={game} current={i} notes={replay.annotations} onGo={go} />
        </Card>
      </div>

      {rivalList && (
        <Card title={`Lista de ${game.opponent} · lo que le queda por ver`}>
          <p className="mb-3 text-xs text-muted">Cartas de su lista que aún no han salido en esta acción (están en su mazo, mano o premios). Las vistas son las que tiene en juego o en el descarte; se actualiza al avanzar el replay.</p>
          <RivalListView text={rivalList} side={step.board.opp} />
        </Card>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        <Card title="Anotación de coaching">
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {NOTE_KINDS.map((k) => (
                <button key={k.value} type="button" aria-pressed={noteKind === k.value} onClick={() => setNoteKind(k.value)} className={cx('flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs pointer-coarse:min-h-11', noteKind === k.value ? 'border-accent bg-accent/10' : 'border-line text-muted')}>
                  <span className={cx('size-2 rounded-full', k.cls)} /> {k.label}
                </button>
              ))}
            </div>
            <textarea className="field min-h-16" value={noteText} maxLength={1000} onChange={(e) => setNoteText(e.target.value)} placeholder="Qué debí hacer, por qué es clave…" aria-label="Nota" />
            <Button size="sm" variant="primary" disabled={busy} onClick={() => void run(addNote)}>
              <Flag className="size-3.5" /> Marcar la acción {i + 1}
            </Button>
            {notesHere.length > 0 && <p className="text-xs text-muted">Esta acción ya tiene {notesHere.length} {notesHere.length === 1 ? 'nota' : 'notas'}.</p>}
          </div>
        </Card>
        <Card title={`Notas de la partida · ${replay.annotations.length}`} bodyClass="p-0">
          {!replay.annotations.length ? (
            <p className="p-4 text-sm text-muted">Marca los misplays y las jugadas clave para repasarlas antes del torneo.</p>
          ) : (
            <ul className="divide-y divide-line">
              {replay.annotations.map((a, k) => {
                const kind = NOTE_KINDS.find((n) => n.value === a.kind)!
                return (
                  <li key={k} className="flex items-start gap-2 px-4 py-2 text-sm">
                    <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', kind.cls)} />
                    <button type="button" className="min-w-0 flex-1 text-left pointer-coarse:min-h-11" onClick={() => go(a.step)}>
                      <span className="block text-xs text-muted">
                        {kind.label} · acción {a.step + 1} · {game.turns[game.steps[a.step]?.turn ?? 0]?.label}
                      </span>
                      {a.note || <span className="text-faint">sin texto</span>}
                    </button>
                    <button type="button" aria-label="Borrar nota" className="grid shrink-0 place-items-center text-faint hover:text-rose-600 pointer-coarse:size-11" onClick={() => removeNote(k)}>
                      <Trash2 className="size-3.5" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>
      {zoom && <CardZoom name={zoom.name} mon={zoom.mon} art={artFor(arts, zoom.name)} onClose={() => setZoom(null)} />}
      {discard && <DiscardView side={step.board[discard]} arts={arts} onClose={() => setDiscard(null)} />}
    </div>
  )
}
