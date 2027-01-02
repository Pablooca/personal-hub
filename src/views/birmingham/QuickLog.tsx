import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, FileText, Plus, Trash2 } from 'lucide-react'
import { Button, Modal, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import {
  BO1_SCORES, BO3_SCORES, SESSIONS, causeFor, fitReasons, gamesOfScore, mullText, reasonLabel, recText, resultOfScore, scoreOf, liveRecord,
  type LogEntry, type Score,
} from '../../lib/pokemon/quickLog'
import { roundFormat } from '../../lib/pokemon/stats'
import { addDaysKey } from '../../lib/studyPlan'
import type { MatchFormat, MatchSession, NewRow, Tournament } from '../../lib/types'
import { useSubmit } from '../../lib/useSubmit'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'
import { Combobox, DeckIcons, RESULT_STYLES } from '../pokemon/parts'
import { useBirmingham } from './context'
import { matchEntry, roundEntry, useLogEntries } from './logData'
import { LossReasons, RivalConcedes } from './LossReasons'
import { Mulligans } from './Mulligans'
import { defaultFormat, rivalFields } from './shared'
import { deckLabel } from './ui'

type Rival = { id: string; custom: string }
const NONE: Rival = { id: '', custom: '' }

const SCORE_TONE = (s: Score) => RESULT_STYLES[resultOfScore(s)].cls
const SCORE_LABEL: Record<Score, string> = { W: 'W', L: 'L', T: 'T', '2-0': '2-0', '2-1': '2-1', '1-2': '1-2', '0-2': '0-2', '1-1': '1-1' }

/**
 * Quick log: result, rival, who went first and, on a loss, why. Under 15 seconds per game;
 * «Guardar y otra» keeps the deck, format, session and tournament for the next one.
 */
export function QuickLog({ edit, tournament, onClose, onFullForm }: { edit?: LogEntry | null; tournament?: Tournament | null; onClose: () => void; onFullForm?: () => void }) {
  const { data, create, update, remove, savedMessage } = useData()
  const toast = useToast()
  const { busy, run, open: stillOpen } = useSubmit()
  const { file, meta, deckId: activeDeck } = useBirmingham()
  const entries = useLogEntries(file)
  const today = toDateKey(new Date())
  const match = edit?.source === 'match' ? data.pokemon_matches.find((m) => m.id === edit.id) : undefined
  const round = edit?.source === 'round' ? data.tournament_rounds.find((r) => r.id === edit.id) : undefined
  const t = tournament ?? (round ? data.tournaments.find((x) => x.id === round.tournament_id) : null) ?? null
  const last = entries.find((e) => e.source === 'match')

  const [deck, setDeck] = useState(edit?.deckId ?? t?.deck_id ?? activeDeck ?? '')
  const [format, setFormat] = useState<MatchFormat>(edit?.format ?? (t ? t.swiss_format : defaultFormat(today)))
  const [session, setSession] = useState<Exclude<MatchSession, ''>>(edit?.session ?? (last?.session && last.session !== 'tournament' ? last.session : 'testing'))
  const [score, setScore] = useState<Score | null>(edit ? scoreOf(edit.format, edit.result, edit.games) : null)
  const [first, setFirst] = useState<boolean | null>(edit ? edit.first : null)
  const initialRival = (): Rival => {
    if (!edit) return NONE
    const row = match ?? round
    if (!row) return NONE
    if (meta.decks.some((d) => d.id === edit.rival)) return { id: edit.rival, custom: '' }
    return edit.rivalName ? { id: '', custom: edit.rivalName } : NONE
  }
  const [rival, setRival] = useState<Rival>(initialRival)
  const [rivalTouched, setRivalTouched] = useState(false)
  const [reasons, setReasons] = useState<string[]>(edit?.reasons ?? [])
  const [lesson, setLesson] = useState(edit?.lesson ?? '')
  const [mulls, setMulls] = useState(edit?.mulls ?? 0)
  const [oppMulls, setOppMulls] = useState(edit?.oppMulls ?? 0)
  const [date, setDate] = useState(edit?.date ?? (t ? t.date : today))
  const [opponent, setOpponent] = useState(match?.opponent_name ?? round?.opponent_name ?? '')
  const [more, setMore] = useState(Boolean(edit && edit.result !== 'loss' && edit.lesson))
  const [saved, setSaved] = useState<LogEntry[]>([])
  const firstBtn = useRef<HTMLButtonElement>(null)

  // What would be lost by closing: one game's answers (the context above them is kept between games anyway).
  const now = JSON.stringify([score, first, rival.id, rival.custom.trim(), reasons, lesson.trim(), mulls, oppMulls, opponent.trim(), ...(edit ? [deck, format, session, date] : [])])
  const [blank, setBlank] = useState(now)
  const dirty = now !== blank

  const loss = score !== null && resultOfScore(score) === 'loss'
  const scores = format === 'bo1' ? BO1_SCORES : BO3_SCORES
  const ok = !busy && (score !== null || Boolean(edit))
  const nextRound = t ? Math.max(0, ...data.tournament_rounds.filter((r) => r.tournament_id === t.id && r.phase === 'swiss').map((r) => r.number)) + 1 : 0
  const roundRow = t ? data.tournament_rounds.filter((r) => r.tournament_id === t.id) : []

  // Quick buttons: the rivals I meet most lately, filled with the most played of the meta.
  const quick = useMemo(() => {
    const since = addDaysKey(today, -30)
    const freq = new Map<string, number>()
    for (const e of entries) if (e.date >= since && meta.decks.some((d) => d.id === e.rival)) freq.set(e.rival, (freq.get(e.rival) ?? 0) + 1)
    const mine = [...freq].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => id)
    const top = [...meta.decks].sort((a, b) => b.p1 - a.p1).map((d) => d.id)
    return [...new Set([...mine, ...top])].slice(0, 8).map((id) => meta.decks.find((d) => d.id === id)!)
  }, [entries, meta.decks, today])
  const options = useMemo(() => [...meta.decks].sort((a, b) => b.p1 - a.p1).map((d) => ({ value: d.id, label: d.name, icon: <DeckIcons icons={d.icons} size={20} /> })), [meta.decks])

  const pickRival = (r: Rival) => {
    setRival(r)
    setRivalTouched(true)
  }

  function rivalPatch() {
    const deckM = rival.id ? meta.decks.find((d) => d.id === rival.id) : undefined
    if (deckM) return rivalFields(deckM)
    if (rival.custom.trim()) return { opponent_archetype: 'other', opponent_icons: [] as string[], opponent_deck_name: rival.custom.trim().slice(0, 120) }
    return { opponent_archetype: '', opponent_icons: [] as string[], opponent_deck_name: '' }
  }

  const save = (another: boolean) => run(() => write(another))
  async function write(another: boolean) {
    if (!ok) return
    const r = score ? resultOfScore(score) : (edit?.result ?? 'win')
    const keepReasons = fitReasons(r, reasons)
    const keepLesson = lesson.trim().slice(0, 200)
    // New fields are only sent when they matter, so games still save before schema.sql adds them.
    const extra = {
      ...(keepReasons.length || (edit?.reasons.length ?? 0) ? { reasons: keepReasons } : {}),
      ...(keepLesson || edit?.lesson ? { lesson: keepLesson } : {}),
      ...(mulls || edit?.mulls ? { mulligans: mulls } : {}),
      ...(oppMulls || edit?.oppMulls ? { opp_mulligans: oppMulls } : {}),
    }
    const scoreChanged = !edit || score !== scoreOf(edit.format, edit.result, edit.games) || format !== edit.format
    // Only who went first changed: the rest of what each game says stays.
    const kept = edit?.games ?? []
    const games = score && scoreChanged ? gamesOfScore(score, first) : edit && first !== edit.first ? kept.map((g, i) => (i === 0 ? { ...g, went_first: first } : g)) : kept
    const rivalSet = !edit || rivalTouched ? rivalPatch() : {}
    let entry: LogEntry | null = null
    let id = edit?.id ?? ''
    if (t) {
      const base = { result: r, games, went_first: first, opponent_name: opponent.trim().slice(0, 120), ...rivalSet, ...extra }
      if (round) {
        if (!(await update('tournament_rounds', round.id, base))) return
      } else {
        const row = { tournament_id: t.id, phase: 'swiss' as const, number: nextRound, won_dice: null, opponent_archetype: '', opponent_icons: [], opponent_deck_name: '', opponent_pokemon: [], opponent_record: null, my_pokemon: [], opponent_list: '', table_number: null, notes: '', ...base }
        const savedRow = await create('tournament_rounds', row)
        if (!savedRow) return
        id = savedRow.id
        entry = roundEntry(file, t, savedRow)
      }
    } else {
      const patch = {
        date, format, result: r, games, went_first: first, deck_id: deck || null, opponent_name: opponent.trim().slice(0, 120), ...rivalSet,
        cause: causeFor(keepReasons, match?.cause ?? ''), ...extra,
        ...(session !== 'testing' || match?.session ? { session } : {}),
      }
      if (match) {
        if (!(await update('pokemon_matches', match.id, patch))) return
      } else {
        const row: NewRow<'pokemon_matches'> = {
          game: 'tcg', won_dice: null, team_id: null, venue: '', opponent_archetype: '', opponent_icons: [], opponent_deck_name: '', opponent_pokemon: [], my_pokemon: [], teams: null, replays: [], notes: '', ...patch,
        }
        const savedRow = await create('pokemon_matches', row)
        if (!savedRow) return
        id = savedRow.id
        entry = matchEntry(file, savedRow)
      }
    }
    const done = t ? 'Ronda guardada' : 'Partida guardada'
    const message = savedMessage(id, done)
    // Between games the list below is the confirmation: only speak up if it has not reached the server.
    if (!another || edit || message !== done) toast('success', message)
    if (!stillOpen()) return
    if (!another || edit) return onClose()
    if (entry) setSaved((s) => [...s, entry!])
    // Next game of the session: same deck, format, session and tournament.
    setScore(null)
    setFirst(null)
    setRival(NONE)
    setRivalTouched(false)
    setReasons([])
    setLesson('')
    setMulls(0)
    setOppMulls(0)
    setOpponent('')
    setBlank(JSON.stringify([null, null, '', '', [], '', 0, 0, '']))
    firstBtn.current?.focus()
  }

  async function del() {
    if (!edit) return
    onClose()
    await remove(edit.source === 'match' ? 'pokemon_matches' : 'tournament_rounds', edit.id)
  }

  // Keyboard: W/L/T (BO1) or 1–5 (BO3) for the result, P/S who went first, Enter saves.
  const saveRef = useRef(save)
  saveRef.current = save
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      const typing = el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable
      if (e.metaKey || e.ctrlKey || e.altKey) {
        if (e.key === 'Enter') (e.preventDefault(), void saveRef.current(false))
        return
      }
      if (e.key === 'Enter' && !typing && el.tagName !== 'SELECT') return (e.preventDefault(), void saveRef.current(!edit))
      if (typing || el.tagName === 'SELECT') return
      const k = e.key.toLowerCase()
      const s = format === 'bo1' ? ({ w: 'W', l: 'L', t: 'T', v: 'W', d: 'L', e: 'T' } as Record<string, Score>)[k] : BO3_SCORES[Number(k) - 1]
      if (s) return (e.preventDefault(), setScore(s))
      if (k === 'p') return (e.preventDefault(), setFirst((x) => (x === true ? null : true)))
      if (k === 's') return (e.preventDefault(), setFirst((x) => (x === false ? null : false)))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [format, edit])
  // The dialog focuses its first field: move it to the result so the shortcuts work at once.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (window.matchMedia('(pointer: fine)').matches) firstBtn.current?.focus()
    })
    return () => cancelAnimationFrame(id)
  }, [])

  const sessionRec = liveRecord(saved)
  const tRec = t ? liveRecord(roundRow.map((r) => roundEntry(file, t, r)).filter((x): x is LogEntry => x !== null)) : null
  const pool = data.tcg_decks.filter((d) => d.testing === 'active')
  const decks = [...pool, ...data.tcg_decks.filter((d) => d.testing !== 'active')]

  return (
    <Modal
      open
      wide
      onClose={onClose}
      dirty={dirty}
      title={
        <span className="flex flex-wrap items-center gap-x-2">
          {edit ? 'Editar partida' : t ? `${t.name} · Ronda ${nextRound}` : 'Registro rápido'}
          {t && tRec && <span className="num rounded-md border border-line px-1.5 py-0.5 text-[11px] text-muted">{recText(tRec)}</span>}
        </span>
      }
      footer={
        <>
          {edit ? (
            <Button variant="danger" className="mr-auto" onClick={() => void del()} aria-label="Eliminar partida">
              <Trash2 className="size-4" /> <span className="max-sm:sr-only">Eliminar</span>
            </Button>
          ) : (
            onFullForm && (
              <button type="button" onClick={onFullForm} className="mr-auto inline-flex min-h-9 items-center gap-1 text-xs text-muted hover:text-fg pointer-coarse:min-h-11" title="Para pegar el Game Log de TCG Live">
                <FileText className="size-3.5" /> <span className="max-sm:hidden">Formulario completo</span>
                <span className="sm:hidden">Completo</span>
              </button>
            )
          )}
          {edit ? (
            <Button variant="primary" disabled={!ok} onClick={() => void save(false)}>
              Guardar
            </Button>
          ) : (
            <>
              <Button disabled={!ok} onClick={() => void save(false)}>
                Guardar
              </Button>
              <Button variant="primary" disabled={!ok} onClick={() => void save(true)}>
                <Plus className="size-4" /> Guardar y otra
              </Button>
            </>
          )}
        </>
      }
    >
      <div className="space-y-4">
        {/* Context: set once, kept between games. */}
        <div className="flex flex-wrap items-center gap-2">
          {!t ? (
            <select className="field h-9 w-auto max-w-full min-w-0 flex-1 py-1 text-sm pointer-coarse:h-11" aria-label="Mi lista" value={deck} onChange={(e) => setDeck(e.target.value)}>
              <option value="">Sin lista</option>
              {decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {deckLabel(d)}
                </option>
              ))}
            </select>
          ) : (
            <span className="min-w-0 flex-1 truncate text-xs text-muted">
              {data.tcg_decks.find((d) => d.id === t.deck_id)?.name ?? 'Sin lista'} · {roundFormat(t, { phase: 'swiss', number: round?.number ?? nextRound }).toUpperCase()}
            </span>
          )}
          {!t && <Pills label="Formato" value={format} options={[{ value: 'bo1', label: 'BO1' }, { value: 'bo3', label: 'BO3' }]} onChange={(f) => (setFormat(f), setScore(null))} />}
        </div>
        {!t && <Pills label="Tipo de sesión" value={session} options={SESSIONS} onChange={setSession} full />}

        <div>
          <span className="label">Resultado</span>
          <div role="radiogroup" aria-label="Resultado" className={cx('grid gap-2', format === 'bo1' ? 'grid-cols-3' : 'grid-cols-5')}>
            {scores.map((s, i) => (
              <button
                key={s}
                ref={i === 0 ? firstBtn : undefined}
                type="button"
                role="radio"
                aria-checked={score === s}
                onClick={() => setScore(score === s ? null : s)}
                className={cx('num flex h-14 flex-col items-center justify-center rounded-xl border text-xl font-bold transition', score === s ? SCORE_TONE(s) + ' ring-2 ring-current/30' : 'border-line bg-surface-2 text-muted hover:border-line-strong hover:text-fg')}
              >
                {SCORE_LABEL[s]}
                <span className="hidden text-[10px] font-normal opacity-60 pointer-fine:block">{format === 'bo1' ? s : i + 1}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="label">Rival</span>
          <div className="mb-2 grid grid-cols-4 gap-1.5 sm:grid-cols-8">
            {quick.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={rival.id === d.id}
                title={d.name}
                onClick={() => pickRival(rival.id === d.id ? NONE : { id: d.id, custom: '' })}
                className={cx('flex min-w-0 flex-col items-center gap-0.5 rounded-lg border px-1 py-1.5 transition', rival.id === d.id ? 'border-accent bg-accent/10' : 'border-line bg-surface-2 hover:border-line-strong')}
              >
                <DeckIcons icons={d.icons} size={26} label={d.name} />
                <span className="line-clamp-1 w-full text-center text-[10px] leading-tight text-muted">{d.name}</span>
              </button>
            ))}
          </div>
          <Combobox
            label="Buscar rival"
            free
            value={rival.id || rival.custom}
            options={options}
            placeholder="Busca otro arquetipo o escríbelo…"
            onChange={(v) => pickRival(meta.decks.some((d) => d.id === v) ? { id: v, custom: '' } : { id: '', custom: v })}
          />
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-3">
        <div>
          <span className="label">Empecé</span>
          <Pills
            label="Quién empezó"
            value={first === null ? '' : first ? 'y' : 'n'}
            options={[
              { value: 'y', label: 'Going 1st' },
              { value: 'n', label: 'Going 2nd' },
            ]}
            onChange={(v) => setFirst(v === (first === null ? '' : first ? 'y' : 'n') ? null : v === 'y')}
            toggle
          />
        </div>
        <Mulligans mine={mulls} rival={oppMulls} onMine={setMulls} onRival={setOppMulls} />
        </div>

        {score !== null && resultOfScore(score) === 'win' && <RivalConcedes reasons={reasons} onReasons={setReasons} />}
        {loss && <LossReasons reasons={reasons} onReasons={setReasons} lesson={lesson} onLesson={setLesson} onEnter={() => void save(!edit)} />}

        <div>
          <button type="button" onClick={() => setMore((x) => !x)} aria-expanded={more} className="inline-flex min-h-8 items-center gap-1 text-xs text-muted hover:text-fg pointer-coarse:min-h-11">
            <ChevronDown className={cx('size-3.5 transition', more && 'rotate-180')} /> Más: {!t && 'fecha, '}nombre del rival{!loss && ' y nota'}
          </button>
          {more && (
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {!t && <input type="date" className="field" aria-label="Fecha" value={date} onChange={(e) => setDate(e.target.value)} />}
              <input className="field" placeholder="Nombre del rival" aria-label="Nombre del rival" maxLength={120} value={opponent} onChange={(e) => setOpponent(e.target.value)} />
              {!loss && <input className="field sm:col-span-2" placeholder="Nota de la partida (opcional)" aria-label="Nota" maxLength={200} value={lesson} onChange={(e) => setLesson(e.target.value)} />}
            </div>
          )}
        </div>

        <p className="hidden text-[11px] text-faint pointer-fine:block">
          Teclado: {format === 'bo1' ? 'W / L / T' : '1–5'} resultado · P / S empecé 1.º o 2.º · Enter {edit ? 'guarda' : 'guarda y sigue'} · Esc cierra
        </p>

        {saved.length > 0 && (
          <div className="rounded-xl border border-line bg-surface-2 p-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="eyebrow">Esta sesión</span>
              <span className="num font-semibold">
                {recText(sessionRec)} · {sessionRec.rate === null ? '—' : `${Math.round(sessionRec.rate)} %`}
              </span>
            </div>
            <ul className="space-y-1 text-xs">
              {saved.map((e) => (
                <li key={e.key} className="flex items-center gap-2">
                  <span className={cx('num w-9 rounded border px-1 text-center font-semibold', RESULT_STYLES[e.result].cls)}>{scoreOf(e.format, e.result, e.games) ?? RESULT_STYLES[e.result].short}</span>
                  <DeckIcons icons={e.rivalIcons} size={18} />
                  <span className="min-w-0 flex-1 truncate">{e.rivalName || 'Sin identificar'}</span>
                  {(e.reasons.length > 0 || e.mulls + e.oppMulls > 0) && <span className="truncate text-muted">{[e.reasons.map(reasonLabel).join(', '), mullText(e.mulls, e.oppMulls)].filter(Boolean).join(' · ')}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  )
}

/** One-tap pill group (a radio group; `toggle` lets the active one be cleared). */
function Pills<T extends string>({ label, value, options, onChange, full, toggle }: { label: string; value: T | ''; options: { value: T; label: string }[]; onChange: (v: T) => void; full?: boolean; toggle?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label} className={cx('inline-flex rounded-lg border border-line bg-surface-2 p-0.5', full && 'flex w-full')}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          title={toggle && value === o.value ? 'Pulsa otra vez para quitarlo' : undefined}
          className={cx('h-9 min-w-0 rounded-md px-3 text-sm font-medium whitespace-nowrap transition pointer-coarse:h-11', full && 'flex-1 px-1', value === o.value ? 'bg-surface text-fg shadow-sm ring-1 ring-line' : 'text-muted hover:text-fg')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

