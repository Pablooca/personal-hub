import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, FileText, Plus, Trash2, X } from 'lucide-react'
import { Button, Modal, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import {
  BO1_SCORES, BO3_SCORES, LOSS_REASONS, SESSIONS, causeFor, cleanReason, gamesOfScore, isBuiltIn, reasonLabel, recText, resultOfScore, scoreOf, liveRecord,
  type LogEntry, type Score,
} from '../../lib/pokemon/quickLog'
import { roundFormat } from '../../lib/pokemon/stats'
import { addDaysKey } from '../../lib/studyPlan'
import type { MatchFormat, MatchSession, NewRow, Tournament } from '../../lib/types'
import { useData } from '../../state/data'
import { Combobox, DeckIcons, RESULT_STYLES } from '../pokemon/parts'
import { useBirmingham } from './context'
import { matchEntry, readCustomReasons, roundEntry, saveCustomReasons, useLogEntries } from './logData'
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
  const { data, create, update, remove } = useData()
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
  const [date, setDate] = useState(edit?.date ?? (t ? t.date : today))
  const [opponent, setOpponent] = useState(match?.opponent_name ?? round?.opponent_name ?? '')
  const [more, setMore] = useState(false)
  const [customs, setCustoms] = useState(readCustomReasons)
  const [editChips, setEditChips] = useState(false)
  const [newChip, setNewChip] = useState('')
  const [saved, setSaved] = useState<LogEntry[]>([])
  const [busy, setBusy] = useState(false)
  const firstBtn = useRef<HTMLButtonElement>(null)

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

  // Custom reasons: the ones added here plus any already used in my games.
  const chips = useMemo(() => {
    const used = entries.flatMap((e) => e.reasons).filter((r) => !isBuiltIn(r))
    return [...LOSS_REASONS.map(([k]) => k as string), ...new Set([...customs, ...used, ...reasons.filter((r) => !isBuiltIn(r))])]
  }, [customs, entries, reasons])

  const pickRival = (r: Rival) => {
    setRival(r)
    setRivalTouched(true)
  }
  const toggleReason = (r: string) => setReasons((x) => (x.includes(r) ? x.filter((y) => y !== r) : [...x, r]))
  function addChip() {
    const c = cleanReason(newChip)
    if (!c) return
    const list = customs.includes(c) || isBuiltIn(c) ? customs : [...customs, c]
    setCustoms(list)
    saveCustomReasons(list)
    if (!reasons.includes(c)) setReasons([...reasons, c])
    setNewChip('')
  }
  function dropChip(c: string) {
    const list = customs.filter((x) => x !== c)
    setCustoms(list)
    saveCustomReasons(list)
    setReasons((x) => x.filter((y) => y !== c))
  }

  function rivalPatch() {
    const deckM = rival.id ? meta.decks.find((d) => d.id === rival.id) : undefined
    if (deckM) return rivalFields(deckM)
    if (rival.custom.trim()) return { opponent_archetype: 'other', opponent_icons: [] as string[], opponent_deck_name: rival.custom.trim().slice(0, 120) }
    return { opponent_archetype: '', opponent_icons: [] as string[], opponent_deck_name: '' }
  }

  async function save(another: boolean) {
    if (!ok) return
    setBusy(true)
    const r = score ? resultOfScore(score) : (edit?.result ?? 'win')
    const keepReasons = r === 'loss' ? reasons : []
    const keepLesson = lesson.trim().slice(0, 200)
    // New fields are only sent when they matter, so games still save before schema.sql adds them.
    const extra = {
      ...(keepReasons.length || (edit?.reasons.length ?? 0) ? { reasons: keepReasons } : {}),
      ...(keepLesson || edit?.lesson ? { lesson: keepLesson } : {}),
    }
    const scoreChanged = !edit || score !== scoreOf(edit.format, edit.result, edit.games) || first !== edit.first || format !== edit.format
    const games = score && scoreChanged ? gamesOfScore(score, first) : (edit?.games ?? [])
    const rivalSet = !edit || rivalTouched ? rivalPatch() : {}
    let entry: LogEntry | null = null
    if (t) {
      const base = { result: r, games, went_first: first, opponent_name: opponent.trim().slice(0, 120), ...rivalSet, ...extra }
      if (round) {
        await update('tournament_rounds', round.id, base)
      } else {
        const row = { tournament_id: t.id, phase: 'swiss' as const, number: nextRound, won_dice: null, opponent_archetype: '', opponent_icons: [], opponent_deck_name: '', opponent_pokemon: [], opponent_record: null, my_pokemon: [], opponent_list: '', table_number: null, notes: '', ...base }
        const savedRow = await create('tournament_rounds', row)
        if (savedRow) entry = roundEntry(file, t, savedRow)
      }
    } else {
      const patch = {
        date, format, result: r, games, went_first: first, deck_id: deck || null, opponent_name: opponent.trim().slice(0, 120), ...rivalSet,
        cause: causeFor(keepReasons, match?.cause ?? ''), ...extra,
        ...(session !== 'testing' || match?.session ? { session } : {}),
      }
      if (match) await update('pokemon_matches', match.id, patch)
      else {
        const row: NewRow<'pokemon_matches'> = {
          game: 'tcg', won_dice: null, team_id: null, venue: '', opponent_archetype: '', opponent_icons: [], opponent_deck_name: '', opponent_pokemon: [], my_pokemon: [], teams: null, replays: [], notes: '', ...patch,
        }
        const savedRow = await create('pokemon_matches', row)
        if (savedRow) entry = matchEntry(file, savedRow)
      }
    }
    setBusy(false)
    if (!another || edit) return onClose()
    if (entry) setSaved((s) => [...s, entry!])
    // Next game of the session: same deck, format, session and tournament.
    setScore(null)
    setFirst(null)
    setRival(NONE)
    setRivalTouched(false)
    setReasons([])
    setLesson('')
    setOpponent('')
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
              <button type="button" onClick={onFullForm} className="mr-auto inline-flex min-h-9 items-center gap-1 text-xs text-muted hover:text-fg" title="Para pegar el Game Log de TCG Live">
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
            <select className="field h-9 w-auto max-w-full min-w-0 flex-1 py-1 text-sm" aria-label="Mi lista" value={deck} onChange={(e) => setDeck(e.target.value)}>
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

        {loss && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="label mb-0">¿Por qué perdiste?</span>
              <button type="button" className="text-xs text-muted hover:text-fg" onClick={() => setEditChips((x) => !x)} aria-pressed={editChips}>
                {editChips ? 'Listo' : 'Editar motivos'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {chips.map((c) => {
                const on = reasons.includes(c)
                const custom = !isBuiltIn(c)
                return (
                  <span key={c} className="inline-flex">
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleReason(c)}
                      className={cx('min-h-8 rounded-full border px-3 text-xs transition', on ? 'border-rose-500/60 bg-rose-500/20 font-semibold text-rose-800 dark:text-rose-200' : 'border-line bg-surface text-muted hover:text-fg', editChips && custom && 'rounded-r-none')}
                    >
                      {reasonLabel(c)}
                    </button>
                    {editChips && custom && customs.includes(c) && (
                      <button type="button" aria-label={`Quitar el motivo ${c}`} onClick={() => dropChip(c)} className="grid min-h-8 place-items-center rounded-r-full border border-l-0 border-line px-1.5 text-muted hover:text-rose-600">
                        <X className="size-3" />
                      </button>
                    )}
                  </span>
                )
              })}
              {editChips && (
                <form
                  className="inline-flex"
                  onSubmit={(e) => {
                    e.preventDefault()
                    addChip()
                  }}
                >
                  <input className="field h-8 w-40 rounded-r-none py-0 text-xs" placeholder="Nuevo motivo…" maxLength={40} value={newChip} onChange={(e) => setNewChip(e.target.value)} aria-label="Nuevo motivo" />
                  <button type="submit" className="grid h-8 place-items-center rounded-r-lg border border-l-0 border-line px-2 text-muted hover:text-fg" aria-label="Añadir motivo">
                    <Plus className="size-3.5" />
                  </button>
                </form>
              )}
            </div>
            <input
              className="field mt-2 text-sm"
              maxLength={200}
              value={lesson}
              placeholder="¿Qué haría diferente? (opcional)"
              aria-label="¿Qué haría diferente?"
              onChange={(e) => setLesson(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !(e.metaKey || e.ctrlKey)) {
                  e.preventDefault()
                  void save(!edit)
                }
              }}
            />
          </div>
        )}

        <div>
          <button type="button" onClick={() => setMore((x) => !x)} aria-expanded={more} className="inline-flex min-h-8 items-center gap-1 text-xs text-muted hover:text-fg">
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
                  {e.reasons.length > 0 && <span className="truncate text-muted">{e.reasons.map(reasonLabel).join(', ')}</span>}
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
          className={cx('h-9 min-w-0 rounded-md px-3 text-sm font-medium whitespace-nowrap transition', full && 'flex-1 px-1', value === o.value ? 'bg-surface text-fg shadow-sm ring-1 ring-line' : 'text-muted hover:text-fg')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

