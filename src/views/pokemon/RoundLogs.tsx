import { useMemo, useState } from 'react'
import { FileText, Plus, Trash2 } from 'lucide-react'
import { Button, Field, cx } from '../../components/ui'
import { DECK_SECTIONS, parseDeck } from '../../lib/pokemon/deck'
import { DEFAULT_PLAYER, isPtcglLog, parseLog, type ParsedLog, type Side } from '../../lib/pokemon/ptcgl'
import { listProgress, SECTION_LABEL } from '../../lib/pokemon/rivalList'
import type { PtcglReplay } from '../../lib/types'
import { RESULT_STYLES } from './parts'

// ------------------------------------------------------------ my PTCGL name
const PLAYER_KEY = 'ph-ptcgl-player'
export function readPlayer(): string {
  try {
    return localStorage.getItem(PLAYER_KEY) || DEFAULT_PLAYER
  } catch {
    return DEFAULT_PLAYER
  }
}
export function savePlayer(name: string) {
  try {
    localStorage.setItem(PLAYER_KEY, name)
  } catch {
    /* ignore */
  }
}

/** A log pasted in a round, not saved yet. */
export interface PendingLog {
  text: string
  parsed: ParsedLog
}

const outcome = (r: 'win' | 'loss' | 'tie' | null, first: boolean | null) => (
  <>
    {r ? <span className={cx('grid size-6 shrink-0 place-items-center rounded-md border text-[11px] font-bold', RESULT_STYLES[r].cls)}>{RESULT_STYLES[r].short}</span> : <span className="grid size-6 shrink-0 place-items-center rounded-md border border-line text-[11px] text-faint">?</span>}
    <span className="text-xs text-muted">{first === null ? 'salida —' : first ? 'salí 1.º' : 'salí 2.º'}</span>
  </>
)

/** The TCG Live logs of a round: one per game, saved ones and new ones. */
export function RoundLogsField({
  saved,
  pending,
  max,
  onAdd,
  onRemovePending,
  onRemoveSaved,
}: {
  saved: PtcglReplay[]
  pending: PendingLog[]
  max: number
  onAdd: (p: PendingLog) => void
  onRemovePending: (i: number) => void
  onRemoveSaved: (id: string) => void
}) {
  const [text, setText] = useState('')
  const [player, setPlayer] = useState(readPlayer)
  const [open, setOpen] = useState(false)
  const count = saved.length + pending.length
  const valid = isPtcglLog(text)
  const full = count >= max

  function add() {
    if (!valid) return
    onAdd({ text: text.slice(0, 300000), parsed: parseLog(text, player) })
    setText('')
    setOpen(false)
  }

  return (
    <div className="rounded-xl border border-line bg-surface-2 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="label mb-0">Game Logs de TCG Live</span>
        <span className="num text-xs text-faint">
          {count}/{max}
        </span>
      </div>
      <p className="mt-0.5 text-xs text-muted">Uno por partida. Rellena resultado, salida, dado y rival, y la partida queda en Replays de Road to Birmingham.</p>

      {count > 0 && (
        <ul className="mt-2 space-y-1">
          {saved.map((r, k) => (
            <li key={r.id} className="flex items-center gap-2 rounded-lg border border-line bg-surface px-2 py-1.5">
              <span className="num shrink-0 text-xs whitespace-nowrap text-muted">Partida {k + 1}</span>
              {outcome(r.result, r.went_first)}
              <span className="min-w-0 flex-1 truncate text-xs text-faint">vs {r.opponent} · guardado</span>
              <button type="button" aria-label={`Quitar el log de la partida ${k + 1}`} className="grid size-8 shrink-0 place-items-center rounded-lg text-faint hover:text-rose-600 pointer-coarse:size-11" onClick={() => onRemoveSaved(r.id)}>
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
          {pending.map((p, k) => (
            <li key={k} className="flex items-center gap-2 rounded-lg border border-accent/40 bg-surface px-2 py-1.5">
              <span className="num shrink-0 text-xs whitespace-nowrap text-muted">Partida {saved.length + k + 1}</span>
              {outcome(p.parsed.result, p.parsed.wentFirst)}
              <span className="min-w-0 flex-1 truncate text-xs text-faint">vs {p.parsed.opponent} · {p.parsed.turns.length - 1} turnos · nuevo</span>
              <button type="button" aria-label={`Quitar el log nuevo de la partida ${saved.length + k + 1}`} className="grid size-8 shrink-0 place-items-center rounded-lg text-faint hover:text-rose-600 pointer-coarse:size-11" onClick={() => onRemovePending(k)}>
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!full && !open && (
        <button type="button" className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-accent hover:underline pointer-coarse:min-h-11" onClick={() => setOpen(true)}>
          <Plus className="size-4" /> {count ? `Pegar el log de la partida ${count + 1}` : 'Pegar log'}
        </button>
      )}
      {open && (
        <div className="mt-2 space-y-2">
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_10rem]">
            <textarea
              className="field min-h-24 font-mono text-xs leading-relaxed"
              aria-label={`Log de la partida ${count + 1}`}
              spellCheck={false}
              autoComplete="off"
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Pega el log exportado de PTCGL (en inglés)…"
            />
            <Field label="Mi nombre en PTCGL">
              <input
                className="field"
                value={player}
                onChange={(e) => {
                  setPlayer(e.target.value)
                  savePlayer(e.target.value)
                }}
              />
            </Field>
          </div>
          {text.trim() && !valid && <p className="text-xs text-amber-800 dark:text-amber-300">No parece un log de TCG Live (en inglés).</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="button" variant="primary" disabled={!valid} onClick={add}>
              Añadir partida {count + 1}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

/** The rival's deck list, as published by the event. */
export function RivalListField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(!!value)
  const deck = useMemo(() => (value.trim() ? parseDeck(value) : null), [value])
  if (!open)
    return (
      <button type="button" className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-accent hover:underline pointer-coarse:min-h-11" onClick={() => setOpen(true)}>
        <FileText className="size-4" /> Añadir la lista del rival
      </button>
    )
  return (
    <div className="space-y-2">
      <Field label="Lista del rival (formato PTCGL / Limitless)">
        <textarea className="field min-h-32 font-mono text-xs leading-relaxed" spellCheck={false} autoComplete="off" maxLength={6000} value={value} onChange={(e) => onChange(e.target.value)} placeholder={'Pokémon: 12\n4 Riolu MEG 76\n…'} />
      </Field>
      {deck && (
        <p className={cx('text-xs', deck.total === 60 ? 'text-muted' : 'text-amber-800 dark:text-amber-300')}>
          <span className="num">{deck.total}</span> cartas · <span className="num">{deck.counts.pokemon}</span> Pokémon · <span className="num">{deck.counts.trainer}</span> Entrenadores · <span className="num">{deck.counts.energy}</span> Energías
          {deck.total !== 60 && ' · no suma 60: revisa que esté completa'}
        </p>
      )}
      {deck && deck.cards.length > 0 && <RivalListView text={value} compact />}
    </div>
  )
}

/**
 * A rival list grouped by section. With `side` (the rival's board in a replay), each card
 * shows how many copies have been seen and how many are still unseen.
 */
export function RivalListView({ text, side, compact = false }: { text: string; side?: Side | null; compact?: boolean }) {
  const cards = useMemo(() => parseDeck(text).cards, [text])
  const rows = useMemo(() => listProgress(cards, side ?? null), [cards, side])
  const tracking = side !== undefined
  return (
    <div className={cx('grid gap-3', !compact && 'sm:grid-cols-3')}>
      {DECK_SECTIONS.map((sec) => {
        const list = rows.filter((r) => r.card.section === sec)
        if (!list.length) return null
        const total = list.reduce((a, r) => a + r.card.count, 0)
        const left = list.reduce((a, r) => a + r.left, 0)
        return (
          <div key={sec} className="min-w-0">
            <p className="mb-1 flex items-baseline justify-between text-[11px] font-semibold tracking-wide text-faint uppercase">
              <span>{SECTION_LABEL[sec]}</span>
              <span className="num normal-case">{tracking ? `${left} por ver / ${total}` : total}</span>
            </p>
            <ul className={cx('grid gap-x-3', compact && 'sm:grid-cols-2')}>
              {list.map((r, k) => (
                <li key={k} className={cx('flex min-w-0 items-center gap-2 py-0.5 text-xs', tracking && r.left === 0 && 'opacity-40')}>
                  <span className="num w-4 shrink-0 text-right font-semibold">{tracking ? r.left : r.card.count}</span>
                  <span className="min-w-0 flex-1 truncate" title={`${r.card.name} ${r.card.set} ${r.card.number}`.trim()}>
                    {r.card.name}
                  </span>
                  {tracking && r.seen > 0 && <span className="num shrink-0 text-[10px] text-faint">{r.seen}/{r.card.count} vistas</span>}
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
