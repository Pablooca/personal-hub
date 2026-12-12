import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Flag, Trash2, Upload } from 'lucide-react'
import { Badge, Button, Card, Field, Segmented, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import { DEFAULT_PLAYER, SAMPLE_LOG, detectArchetype, parseLog, type Mon, type ParsedLog, type Side } from '../../lib/pokemon/ptcgl'
import type { MatchFormat, NewRow, PtcglReplay, ReplayNote } from '../../lib/types'
import prevo from '../../data/pokemon/prevo.json'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'
import { KNOWN_SLUGS } from '../pokemon/data'
import { DeckIcons, RESULT_STYLES, Sprite } from '../pokemon/parts'
import { useBirmingham } from './context'
import { rivalFields } from './shared'
import { ArchetypePicker, DeckSelect } from './ui'

const PLAYER_KEY = 'ph-ptcgl-player'
const readPlayer = () => {
  try {
    return localStorage.getItem(PLAYER_KEY) || DEFAULT_PLAYER
  } catch {
    return DEFAULT_PLAYER
  }
}
const SAMPLE_ID = 'sample'
const NOTE_KINDS: { value: ReplayNote['kind']; label: string; cls: string }[] = [
  { value: 'misplay', label: 'Misplay / error crítico', cls: 'bg-rose-500' },
  { value: 'key', label: 'Jugada clave', cls: 'bg-emerald-500' },
  { value: 'turning', label: 'Punto de inflexión', cls: 'bg-amber-500' },
]

/** Sprite slug of a card name: "Mega Kangaskhan ex" → kangaskhan-mega, "N's Zoroark ex" → zoroark. */
function monSlug(name: string): string {
  const base = name
    .replace(/^[\w.]+'s\s+/, '')
    .replace(/\s+(ex|V|VSTAR|VMAX)$/i, '')
    .trim()
  const mega = /^Mega\s+/i.test(base)
  const s = base.replace(/^Mega\s+/i, '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  for (const c of mega ? [`${s}-mega`, s] : [s]) if (KNOWN_SLUGS.has(c)) return c
  return 'substitute'
}

/** PTCGL log importer and step-by-step replayer with coaching notes. */
export function ReplayPanel() {
  const { data } = useData()
  const replays = data.ptcgl_replays
  const hasSample = replays.some((r) => r.log_text.trim() === SAMPLE_LOG.trim())
  const [openId, setOpenId] = useState<string>(() => replays[0]?.id ?? SAMPLE_ID)
  const open: PtcglReplay | null = replays.find((r) => r.id === openId) ?? (openId === SAMPLE_ID && !hasSample ? sampleReplay() : (replays[0] ?? (hasSample ? null : sampleReplay())))

  return (
    <div className="grid gap-4 xl:grid-cols-[20rem_minmax(0,1fr)]">
      <div className="space-y-4">
        <Importer onSaved={setOpenId} />
        <Card title="Partidas importadas" bodyClass="p-0">
          <ul className="divide-y divide-line">
            {!hasSample && <ReplayRow r={sampleReplay()} active={open?.id === SAMPLE_ID} onOpen={() => setOpenId(SAMPLE_ID)} sample />}
            {replays.map((r) => (
              <ReplayRow key={r.id} r={r} active={open?.id === r.id} onOpen={() => setOpenId(r.id)} />
            ))}
          </ul>
        </Card>
      </div>
      {open && <Player key={open.id} replay={open} onSaved={setOpenId} />}
    </div>
  )
}

function sampleReplay(): PtcglReplay {
  return { id: SAMPLE_ID, match_id: null, deck_id: null, date: toDateKey(new Date()), player: DEFAULT_PLAYER, opponent: 'PerkaNL', archetype: 'doublade-por', result: null, went_first: true, log_text: SAMPLE_LOG, annotations: [], created_at: new Date().toISOString() }
}

function ReplayRow({ r, active, onOpen, sample }: { r: PtcglReplay; active: boolean; onOpen: () => void; sample?: boolean }) {
  const { remove } = useData()
  const { meta } = useBirmingham()
  const arch = meta.decks.find((d) => d.id === r.archetype)
  return (
    <li className={cx('flex items-center gap-2 px-3 py-2', active && 'bg-accent/5')}>
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-2 text-left">
        {r.result ? <span className={cx('grid size-7 shrink-0 place-items-center rounded-lg border text-xs font-bold', RESULT_STYLES[r.result].cls)}>{RESULT_STYLES[r.result].short}</span> : <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-line text-xs text-faint">?</span>}
        {arch && <DeckIcons icons={arch.icons} size={20} />}
        <span className="min-w-0">
          <span className="block truncate text-sm">
            vs {r.opponent} {sample && <Badge>ejemplo</Badge>}
          </span>
          <span className="block truncate text-[11px] text-faint">
            {arch?.name ?? 'Arquetipo sin detectar'} · {r.date.slice(8)}/{r.date.slice(5, 7)}
            {r.went_first !== null ? ` · ${r.went_first ? '1.º' : '2.º'}` : ''}
          </span>
        </span>
      </button>
      {!sample && (
        <button type="button" aria-label="Borrar replay" className="grid size-8 place-items-center rounded-lg text-faint hover:text-rose-600" onClick={() => void remove('ptcgl_replays', r.id)}>
          <Trash2 className="size-4" />
        </button>
      )}
    </li>
  )
}

// ---------------------------------------------------------------- import
function Importer({ onSaved }: { onSaved: (id: string) => void }) {
  const { data, create } = useData()
  const toast = useToast()
  const { meta, deckId } = useBirmingham()
  const [text, setText] = useState('')
  const [player, setPlayer] = useState(readPlayer)
  const [arch, setArch] = useState('')
  const [result, setResult] = useState<'win' | 'loss' | 'tie' | ''>('')
  const [first, setFirst] = useState<'1' | '2' | ''>('')
  const [deck, setDeck] = useState(deckId)
  const [format, setFormat] = useState<MatchFormat>('bo1')
  const parsed: ParsedLog | null = useMemo(() => (text.trim().length > 30 ? parseLog(text, player) : null), [text, player])

  useEffect(() => {
    if (!parsed) return
    const shares = meta.decks.map((d) => ({ ...d, share: d.d1 }))
    setArch(detectArchetype(shares, parsed.oppPokemon, prevo)?.id ?? '')
    setResult(parsed.result ?? '')
    setFirst(parsed.wentFirst === null ? '' : parsed.wentFirst ? '1' : '2')
  }, [parsed, meta])

  async function save() {
    if (!parsed) return
    if (!result) return toast('error', 'El log no dice quién ganó: marca el resultado.')
    const r = meta.decks.find((d) => d.id === arch)
    const date = toDateKey(new Date())
    const wentFirst = first === '' ? null : first === '1'
    const match: NewRow<'pokemon_matches'> = {
      game: 'tcg', date, format, result, games: [], won_dice: null, went_first: wentFirst, deck_id: deck || null, team_id: null, venue: 'TCG Live', opponent_name: parsed.opponent,
      ...(r ? rivalFields(r) : { opponent_archetype: 'other', opponent_icons: [], opponent_deck_name: '' }), opponent_pokemon: [], my_pokemon: parsed.myPokemon.slice(0, 12), teams: null, replays: [], notes: '', cause: '',
    }
    const m = await create('pokemon_matches', match)
    const rep = await create('ptcgl_replays', { match_id: m?.id ?? null, deck_id: deck || null, date, player: parsed.player, opponent: parsed.opponent.slice(0, 60), archetype: arch, result, went_first: wentFirst, log_text: text.slice(0, 300000), annotations: [] })
    if (rep) {
      toast('success', `Partida contra ${parsed.opponent} registrada en el entreno`)
      setText('')
      onSaved(rep.id)
    }
  }

  return (
    <Card title="Importar log de TCG Live">
      <div className="space-y-3">
        <textarea className="field min-h-28 font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} placeholder="Pega aquí el Game Log exportado de PTCGL (en inglés)…" aria-label="Game log" />
        <Field label="Mi nombre en PTCGL">
          <input
            className="field"
            value={player}
            onChange={(e) => {
              setPlayer(e.target.value)
              try {
                localStorage.setItem(PLAYER_KEY, e.target.value)
              } catch {
                /* ignore */
              }
            }}
          />
        </Field>
        {parsed && (
          <div className="space-y-3 rounded-lg border border-accent/40 bg-accent/5 p-3">
            <p className="text-sm">
              Contra <b>{parsed.opponent}</b> · {parsed.turns.length - 1} turnos · {parsed.steps.length} acciones
            </p>
            <ArchetypePicker decks={meta.decks} value={arch} onChange={setArch} label="Arquetipo rival" placeholder={parsed.oppPokemon.length ? 'No detectado: elígelo' : 'Elige el arquetipo'} />
            <div className="grid grid-cols-3 gap-1.5">
              {(['win', 'tie', 'loss'] as const).map((r) => (
                <button key={r} type="button" aria-pressed={result === r} onClick={() => setResult(r)} className={cx('min-h-9 rounded-lg border text-xs font-semibold', result === r ? RESULT_STYLES[r].cls : 'border-line text-muted')}>
                  {RESULT_STYLES[r].label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Segmented<'1' | '2'> value={first as '1'} onChange={setFirst} options={[{ value: '1', label: '1st' }, { value: '2', label: '2nd' }]} />
              <Segmented<MatchFormat> value={format} onChange={setFormat} options={[{ value: 'bo1', label: 'BO1' }, { value: 'bo3', label: 'BO3' }]} />
            </div>
            <DeckSelect decks={data.tcg_decks} value={deck} onChange={setDeck} label="Versión del mazo" />
            <Button variant="primary" className="w-full" onClick={() => void save()}>
              <Upload className="size-4" /> Registrar partida y replay
            </Button>
          </div>
        )}
      </div>
    </Card>
  )
}

// ---------------------------------------------------------------- player
function Player({ replay, onSaved }: { replay: PtcglReplay; onSaved: (id: string) => void }) {
  const { create, update } = useData()
  const { meta } = useBirmingham()
  const game = useMemo(() => parseLog(replay.log_text, replay.player || DEFAULT_PLAYER), [replay.log_text, replay.player])
  const [i, setI] = useState(0)
  const [noteKind, setNoteKind] = useState<ReplayNote['kind']>('key')
  const [noteText, setNoteText] = useState('')
  const last = game.steps.length - 1
  const step = game.steps[Math.min(i, last)]
  const turn = game.turns[step?.turn ?? 0]
  const arch = meta.decks.find((d) => d.id === replay.archetype)
  const notesHere = replay.annotations.filter((a) => a.step === i)

  const go = (n: number) => setI(Math.max(0, Math.min(last, n)))
  const prevTurn = () => {
    const t = game.turns[step.turn]
    go(i > t.first ? t.first : (game.turns[step.turn - 1]?.first ?? 0))
  }
  const nextTurn = () => go(game.turns[step.turn + 1]?.first ?? last)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select')) return
      if (e.key === 'ArrowRight') (e.shiftKey ? nextTurn : () => go(i + 1))()
      if (e.key === 'ArrowLeft') (e.shiftKey ? prevTurn : () => go(i - 1))()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  async function addNote() {
    const note: ReplayNote = { step: i, kind: noteKind, note: noteText.trim() }
    if (replay.id === SAMPLE_ID) {
      const { id: _id, created_at: _c, ...rest } = replay
      void _id
      void _c
      const row = await create('ptcgl_replays', { ...rest, annotations: [note] })
      if (row) onSaved(row.id)
    } else await update('ptcgl_replays', replay.id, { annotations: [...replay.annotations, note].sort((a, b) => a.step - b.step) })
    setNoteText('')
  }
  const removeNote = (k: number) => void update('ptcgl_replays', replay.id, { annotations: replay.annotations.filter((_, j) => j !== k) })

  if (!step) return <Card>El log está vacío.</Card>
  return (
    <div className="min-w-0 space-y-3">
      <Card bodyClass="p-3">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
          {arch && <DeckIcons icons={arch.icons} size={24} />}
          <span className="font-semibold">
            {game.player} vs {game.opponent}
          </span>
          {arch && <span className="text-muted">({arch.name})</span>}
          {game.wentFirst !== null && <Badge>{game.wentFirst ? 'Going 1st' : 'Going 2nd'}</Badge>}
          {replay.result && <Badge className={RESULT_STYLES[replay.result].cls}>{RESULT_STYLES[replay.result].label}</Badge>}
          <span className="ml-auto text-xs text-muted">{turn?.label}</span>
        </div>

        <BoardSide side={step.board.opp} opp />
        <div className="my-2 flex items-center justify-center gap-2 text-xs text-muted">
          <span className="h-px flex-1 bg-line" />
          Estadio: <span className="font-medium text-fg">{step.board.stadium ?? '—'}</span>
          <span className="h-px flex-1 bg-line" />
        </div>
        <BoardSide side={step.board.me} />

        <div className={cx('mt-3 rounded-lg border p-2 text-sm', step.who === 'me' ? 'border-accent/40 bg-accent/5' : step.who === 'opp' ? 'border-rose-500/30 bg-rose-500/5' : 'border-line bg-surface-2')}>
          <p className="font-medium">{step.line}</p>
          {step.details.map((d, k) => (
            <p key={k} className={cx('text-xs', d.startsWith('•') ? 'pl-3 text-accent' : 'text-muted')}>
              {d}
            </p>
          ))}
        </div>

        <div className="mt-3 flex items-center gap-1">
          <Button size="sm" variant="ghost" aria-label="Turno anterior" onClick={prevTurn}>
            <ChevronsLeft className="size-4" />
          </Button>
          <Button size="sm" variant="ghost" aria-label="Acción anterior" onClick={() => go(i - 1)}>
            <ChevronLeft className="size-4" />
          </Button>
          <div className="relative flex-1">
            <input type="range" min={0} max={last} value={i} onChange={(e) => go(Number(e.target.value))} aria-label="Línea de tiempo" className="w-full accent-[var(--module)]" />
            <div className="pointer-events-none absolute inset-x-1.5 -bottom-1 h-1.5">
              {game.turns.slice(1).map((t) => (
                <span key={t.index} className={cx('absolute h-1.5 w-px', t.who === 'me' ? 'bg-accent' : 'bg-rose-400')} style={{ left: `${(t.first / Math.max(1, last)) * 100}%` }} />
              ))}
              {replay.annotations.map((a, k) => (
                <span key={k} className={cx('absolute -top-4 size-2 -translate-x-1 rounded-full', NOTE_KINDS.find((n) => n.value === a.kind)?.cls)} style={{ left: `${(a.step / Math.max(1, last)) * 100}%` }} />
              ))}
            </div>
          </div>
          <Button size="sm" variant="ghost" aria-label="Siguiente acción" onClick={() => go(i + 1)}>
            <ChevronRight className="size-4" />
          </Button>
          <Button size="sm" variant="ghost" aria-label="Siguiente turno" onClick={nextTurn}>
            <ChevronsRight className="size-4" />
          </Button>
          <span className="num w-14 text-right text-xs text-muted">
            {i + 1}/{last + 1}
          </span>
        </div>
      </Card>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card title="Anotación de coaching">
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {NOTE_KINDS.map((k) => (
                <button key={k.value} type="button" aria-pressed={noteKind === k.value} onClick={() => setNoteKind(k.value)} className={cx('flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs', noteKind === k.value ? 'border-accent bg-accent/10' : 'border-line text-muted')}>
                  <span className={cx('size-2 rounded-full', k.cls)} /> {k.label}
                </button>
              ))}
            </div>
            <textarea className="field min-h-16" value={noteText} maxLength={1000} onChange={(e) => setNoteText(e.target.value)} placeholder="Qué debí hacer, por qué es clave…" aria-label="Nota" />
            <Button size="sm" variant="primary" onClick={() => void addNote()}>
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
                    <button type="button" className="min-w-0 flex-1 text-left" onClick={() => go(a.step)}>
                      <span className="block text-xs text-muted">
                        {kind.label} · acción {a.step + 1} · {game.turns[game.steps[a.step]?.turn ?? 0]?.label}
                      </span>
                      {a.note || <span className="text-faint">sin texto</span>}
                    </button>
                    {replay.id !== SAMPLE_ID && (
                      <button type="button" aria-label="Borrar nota" className="text-faint hover:text-rose-600" onClick={() => removeNote(k)}>
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}

function BoardSide({ side, opp }: { side: Side; opp?: boolean }) {
  return (
    <div className={cx('flex gap-3', opp ? 'flex-col-reverse' : 'flex-col')}>
      <div className="flex items-end justify-center gap-3">
        <MonCard m={side.active} active />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="w-24 shrink-0 text-xs">
          <span className="block truncate font-semibold">{side.name}</span>
          <span className="num block text-muted">
            Premios {side.prizes} · Mano {side.handSize}
          </span>
          <span className="num block text-faint">Descarte {side.discard.length}</span>
        </span>
        <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
          {side.bench.length ? side.bench.map((m, k) => <MonCard key={k} m={m} />) : <span className="text-xs text-faint">Banca vacía</span>}
        </div>
      </div>
      {!opp && side.hand.length > 0 && (
        <div className="flex flex-wrap gap-1">
          <span className="text-[11px] text-muted">Mano:</span>
          {side.hand.map((c, k) => (
            <span key={k} className="rounded border border-line bg-surface-2 px-1.5 py-0.5 text-[11px]">
              {c}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

function MonCard({ m, active }: { m: Mon | null; active?: boolean }) {
  if (!m) return <div className={cx('grid place-items-center rounded-lg border border-dashed border-line text-[11px] text-faint', active ? 'h-24 w-28' : 'h-16 w-20')}>{active ? 'Sin activo' : ''}</div>
  return (
    <div className={cx('relative flex flex-col items-center rounded-lg border bg-surface-2 px-1.5 py-1 text-center', active ? 'w-28 border-accent/50' : 'w-20 border-line')}>
      <Sprite slug={monSlug(m.name)} size={active ? 48 : 32} />
      <span className={cx('w-full truncate leading-tight', active ? 'text-xs font-semibold' : 'text-[10px]')} title={m.name}>
        {m.name}
      </span>
      {m.damage > 0 && <span className="num absolute top-0.5 right-0.5 rounded bg-rose-600 px-1 text-[10px] font-bold text-white">{m.damage}</span>}
      {(m.energy.length > 0 || m.tools.length > 0) && (
        <span className="mt-0.5 flex flex-wrap justify-center gap-0.5" title={[...m.energy, ...m.tools].join(', ')}>
          {m.energy.map((_, k) => (
            <span key={k} className="size-2 rounded-full bg-amber-400" />
          ))}
          {m.tools.map((_, k) => (
            <span key={`t${k}`} className="size-2 rounded-sm bg-sky-400" />
          ))}
        </span>
      )}
    </div>
  )
}
