import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { ArrowUpFromLine, Building2, Circle, Coins, Flag, Hand, Repeat, Skull, Swords, TrendingUp, Trophy, Zap } from 'lucide-react'
import { Modal, cx } from '../../components/ui'
import type { Mon, ParsedLog, Side, Step, StepKind } from '../../lib/pokemon/ptcgl'
import type { ReplayNote } from '../../lib/types'
import { KNOWN_SLUGS } from '../pokemon/data'
import { Sprite } from '../pokemon/parts'
import { artFor, energyType, type CardArt } from './cardArt'

type Arts = Map<string, CardArt>
type Who = 'me' | 'opp'

export const NOTE_KINDS: { value: ReplayNote['kind']; label: string; cls: string }[] = [
  { value: 'misplay', label: 'Misplay / error crítico', cls: 'bg-rose-500' },
  { value: 'key', label: 'Jugada clave', cls: 'bg-emerald-500' },
  { value: 'turning', label: 'Punto de inflexión', cls: 'bg-amber-500' },
]

const ENERGY: Record<string, { bg: string; fg: string; l: string }> = {
  Grass: { bg: '#16a34a', fg: '#fff', l: 'G' },
  Fire: { bg: '#dc2626', fg: '#fff', l: 'R' },
  Water: { bg: '#2563eb', fg: '#fff', l: 'W' },
  Lightning: { bg: '#facc15', fg: '#1f2937', l: 'L' },
  Psychic: { bg: '#9333ea', fg: '#fff', l: 'P' },
  Fighting: { bg: '#b45309', fg: '#fff', l: 'F' },
  Darkness: { bg: '#1e293b', fg: '#e2e8f0', l: 'D' },
  Metal: { bg: '#94a3b8', fg: '#0f172a', l: 'M' },
  Fairy: { bg: '#db2777', fg: '#fff', l: 'Y' },
  Dragon: { bg: '#a16207', fg: '#fff', l: 'N' },
  Special: { bg: '#e5e7eb', fg: '#111827', l: '★' },
  Colorless: { bg: '#e5e7eb', fg: '#111827', l: 'C' },
}
const TYPE_BG: Record<string, string> = {
  Grass: 'from-green-700 to-green-950',
  Fire: 'from-red-700 to-red-950',
  Water: 'from-blue-700 to-blue-950',
  Lightning: 'from-yellow-500 to-amber-800',
  Psychic: 'from-purple-700 to-purple-950',
  Fighting: 'from-orange-800 to-stone-950',
  Darkness: 'from-slate-700 to-slate-950',
  Metal: 'from-slate-400 to-slate-700',
  Dragon: 'from-amber-700 to-amber-950',
  Colorless: 'from-stone-400 to-stone-700',
}

/** Sprite slug of a card name: "Mega Kangaskhan ex" → kangaskhan-mega, "N's Zoroark ex" → zoroark. */
export function monSlug(name: string): string {
  const base = name
    .replace(/^[\w.]+'s\s+/, '')
    .replace(/\s+(ex|V|VSTAR|VMAX)$/i, '')
    .replace(/^(Teal|Wellspring|Hearthflame|Cornerstone) Mask\s+/i, '')
    .trim()
  const mega = /^Mega\s+/i.test(base)
  const s = base.replace(/^Mega\s+/i, '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  for (const c of mega ? [`${s}-mega`, s] : [s]) if (KNOWN_SLUGS.has(c)) return c
  return 'substitute'
}

/** Cards on the board for one player: Pokémon with everything attached and under them. */
const inPlay = (s: Side) => [s.active, ...s.bench].reduce((a, m) => a + (m ? 1 + m.under.length + m.energy.length + m.tools.length : 0), 0)
/** Cards left in the deck, from what is known everywhere else (approximate for the opponent's hand). */
export const deckLeft = (s: Side) => Math.max(0, 60 - s.handSize - s.prizes - inPlay(s) - s.discard.length)

// ---------------------------------------------------------------- cards
function CardBack({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <div className={cx('relative aspect-[63/88] overflow-hidden rounded-[7%] border border-sky-300/30 bg-gradient-to-br from-sky-800 via-indigo-900 to-slate-950 shadow-md', className)} style={style} aria-hidden>
      <div className="absolute inset-[9%] rounded-[6%] border border-sky-300/25" />
      <div className="absolute top-1/2 left-1/2 aspect-square w-[46%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-sky-200/40 bg-gradient-to-b from-sky-300/20 to-transparent" />
    </div>
  )
}

/** A card face: real art when we have it, a typed frame with the sprite when not. */
function Face({ name, art, className }: { name: string; art: CardArt | null; className?: string }) {
  if (/^Basic .+ Energy$/i.test(name)) {
    const e = ENERGY[energyType(name)] ?? ENERGY.Special
    return (
      <div title={name} className={cx('grid aspect-[63/88] w-full place-items-center rounded-[7%] border border-white/25 shadow-lg', className)} style={{ background: `radial-gradient(circle at 50% 40%, ${e.bg} 0%, #0f172a 120%)` }}>
        <span className="grid aspect-square w-[52%] place-items-center rounded-full text-[clamp(10px,2.4cqw,22px)] font-black ring-2 ring-white/60" style={{ background: e.bg, color: e.fg }}>
          {e.l}
        </span>
      </div>
    )
  }
  if (art?.img)
    return <img src={art.img} alt={name} title={name} loading="lazy" decoding="async" referrerPolicy="no-referrer" draggable={false} className={cx('aspect-[63/88] w-full rounded-[7%] object-cover shadow-lg', className)} />
  const type = art?.types[0] ?? 'Colorless'
  const isMon = !art || art.category === 'pokemon'
  return (
    <div title={name} className={cx('flex aspect-[63/88] w-full flex-col items-center justify-between overflow-hidden rounded-[7%] border border-white/20 bg-gradient-to-b p-[6%] shadow-lg', isMon ? TYPE_BG[type] : 'from-slate-600 to-slate-800', className)}>
      <span className="line-clamp-2 w-full text-center text-[clamp(7px,1.4cqw,11px)] leading-tight font-semibold text-white">{name}</span>
      {isMon ? <Sprite slug={monSlug(name)} size={56} className="h-auto w-[78%]" /> : <span className="text-[clamp(7px,1.2cqw,10px)] tracking-wide text-white/70 uppercase">{art?.category === 'energy' ? 'Energía' : 'Entrenador'}</span>}
      <span />
    </div>
  )
}

function EnergyPip({ name }: { name: string }) {
  const e = ENERGY[energyType(name)] ?? ENERGY.Special
  return (
    <span title={name} className="grid aspect-square w-[clamp(11px,2cqw,18px)] place-items-center rounded-full text-[clamp(6px,1.1cqw,9px)] font-bold ring-1 ring-black/40" style={{ background: e.bg, color: e.fg }}>
      {e.l}
    </span>
  )
}

/** A Pokémon in play with its damage, HP bar, energy, tools and evolution stack. */
function MonCard({ m, art, big, focused, hit, onZoom }: { m: Mon; art: CardArt | null; big?: boolean; focused: boolean; hit: number; onZoom: () => void }) {
  const hp = art?.hp ?? null
  const left = hp !== null ? Math.max(0, hp - m.damage) : null
  const ratio = hp ? left! / hp : 1
  return (
    <button type="button" onClick={onZoom} className={cx('group relative shrink-0 text-left transition-transform', big ? 'w-[calc(var(--cw)*1.3)]' : 'w-[var(--cw)]', focused && 'z-10 scale-[1.06]')} aria-label={`${m.name}${m.damage ? `, ${m.damage} de daño` : ''}`}>
      {/* Evolution stack: one card edge per pre-evolution. */}
      {m.under.map((_, k) => (
        <span key={k} title={`Debajo: ${m.under.join(' → ')}`} className="absolute inset-x-[4%] rounded-[7%] border border-white/15 bg-slate-700" style={{ top: `${-(k + 1) * 4}px`, bottom: 0 }} />
      ))}
      <div className={cx('relative rounded-[7%]', focused && 'ph-glow')}>
        <Face name={m.name} art={art} />
        {hp !== null && (
          <div className="absolute inset-x-[5%] bottom-[4%] rounded bg-black/70 px-[4%] py-[2%] backdrop-blur-sm">
            <div className="flex items-baseline justify-between text-[clamp(6px,1.1cqw,10px)] leading-none font-bold text-white">
              <span>PS</span>
              <span className="num">
                {left}/{hp}
              </span>
            </div>
            <div className="mt-[3%] h-[3px] overflow-hidden rounded-full bg-white/20">
              <div className={cx('h-full rounded-full transition-all', ratio > 0.5 ? 'bg-emerald-400' : ratio > 0.25 ? 'bg-amber-400' : 'bg-rose-500')} style={{ width: `${ratio * 100}%` }} />
            </div>
          </div>
        )}
      </div>
      {m.damage > 0 && (
        <span className="num absolute -top-[6%] -right-[10%] grid aspect-square min-w-[clamp(18px,3.2cqw,30px)] place-items-center rounded-full bg-rose-600 px-0.5 text-[clamp(8px,1.4cqw,12px)] font-black text-white shadow-lg ring-2 ring-rose-300/60">{m.damage}</span>
      )}
      {m.energy.length > 0 && (
        <span className="absolute top-[18%] -left-[9%] flex flex-col gap-[2px]">
          {m.energy.slice(0, 6).map((e, k) => (
            <EnergyPip key={k} name={e} />
          ))}
          {m.energy.length > 6 && <span className="num text-center text-[9px] font-bold text-white">+{m.energy.length - 6}</span>}
        </span>
      )}
      {m.tools.length > 0 && (
        <span className="absolute -bottom-[9%] left-1/2 max-w-[110%] -translate-x-1/2 truncate rounded-full bg-sky-500 px-1.5 py-px text-[clamp(6px,1.1cqw,9px)] font-semibold whitespace-nowrap text-white shadow" title={m.tools.join(', ')}>
          {m.tools.join(' · ')}
        </span>
      )}
      {hit > 0 && <span key={hit} className="ph-hit num pointer-events-none absolute -top-[22%] left-1/2 rounded-md bg-rose-600 px-1.5 py-0.5 text-[clamp(10px,2cqw,16px)] font-black text-white shadow-xl">−{hit}</span>}
    </button>
  )
}

function EmptySlot({ big, label }: { big?: boolean; label?: string }) {
  return <div className={cx('grid aspect-[63/88] shrink-0 place-items-center rounded-[7%] border border-dashed border-white/15 text-[clamp(6px,1.1cqw,10px)] text-white/30', big ? 'w-[calc(var(--cw)*1.3)]' : 'w-[var(--cw)]')}>{label}</div>
}

// ---------------------------------------------------------------- one player's half
function Half({ side, who, step, arts, onZoom, onDiscard }: { side: Side; who: Who; step: Step; arts: Arts; onZoom: (name: string, m?: Mon) => void; onDiscard: () => void }) {
  const opp = who === 'opp'
  const isFocus = (name: string) => step.focus.some((f) => f.who === who && f.name === name)
  const hitOn = (name: string) => step.hit.filter((h) => h.who === who && h.name === name).reduce((a, h) => a + h.amount, 0)
  const card = (m: Mon, big?: boolean, k?: number) => <MonCard key={k} m={m} art={artFor(arts, m.name)} big={big} focused={isFocus(m.name)} hit={hitOn(m.name)} onZoom={() => onZoom(m.name, m)} />
  const bench = [...side.bench.map((m, k) => card(m, false, k)), ...Array.from({ length: Math.max(0, 5 - side.bench.length) }, (_, k) => <EmptySlot key={`e${k}`} />)]
  const topDiscard = side.discard.at(-1)
  const deck = deckLeft(side)

  const prizes = (
    <div className="grid grid-cols-2 gap-[3px]" aria-label={`${side.prizes} premios restantes`} title={`${side.prizes} premios restantes`}>
      {Array.from({ length: 6 }, (_, k) => (k < side.prizes ? <CardBack key={k} className="w-[calc(var(--cw)*0.5)]" /> : <div key={k} className="aspect-[63/88] w-[calc(var(--cw)*0.5)] rounded-[7%] border border-dashed border-white/10" />))}
    </div>
  )
  const piles = (
    <div className={cx('flex flex-col items-center gap-2', opp && 'flex-col-reverse')}>
      <div className="relative w-[calc(var(--cw)*0.8)]" title={`Mazo: ${deck} cartas`}>
        <CardBack className="absolute top-[3px] left-[3px] w-full opacity-60" />
        <CardBack className="relative w-full" />
        <span className="num absolute inset-x-0 bottom-[8%] mx-auto w-fit rounded bg-black/70 px-1 text-[clamp(8px,1.3cqw,11px)] font-bold text-white">{deck}</span>
      </div>
      <button type="button" onClick={onDiscard} className="relative w-[calc(var(--cw)*0.8)]" title={`Descarte: ${side.discard.length} cartas`} aria-label={`Ver descarte (${side.discard.length})`}>
        {topDiscard ? <Face name={topDiscard} art={artFor(arts, topDiscard)} className="opacity-80 grayscale-[35%]" /> : <div className="aspect-[63/88] w-full rounded-[7%] border border-dashed border-white/15" />}
        <span className="num absolute inset-x-0 bottom-[8%] mx-auto w-fit rounded bg-black/70 px-1 text-[clamp(8px,1.3cqw,11px)] font-bold text-white">{side.discard.length}</span>
      </button>
    </div>
  )
  const label = (
    <div className={cx('flex items-center gap-2 text-[11px] text-white/70', opp && 'justify-end')}>
      <span className="font-semibold text-white">{side.name}</span>
      <span className="num">Mano {side.handSize}</span>
    </div>
  )
  const hand = opp ? (
    <div className="flex justify-center" aria-label={`Mano del rival: ${side.handSize} cartas`}>
      {Array.from({ length: Math.min(side.handSize, 12) }, (_, k) => (
        <CardBack key={k} className="w-[calc(var(--cw)*0.42)]" style={{ marginLeft: k ? 'calc(var(--cw) * -0.2)' : 0 }} />
      ))}
    </div>
  ) : (
    side.hand.length > 0 && (
      <div className="flex justify-center overflow-hidden pt-1" aria-label="Mi mano">
        {side.hand.map((c, k) => (
          <button key={k} type="button" onClick={() => onZoom(c)} className="w-[calc(var(--cw)*0.72)] shrink-0 transition hover:z-10 hover:-translate-y-2" style={{ marginLeft: k ? 'calc(var(--cw) * -0.22)' : 0 }}>
            <Face name={c} art={artFor(arts, c)} />
          </button>
        ))}
      </div>
    )
  )

  return (
    <div className={cx('flex flex-col gap-2', opp && 'flex-col-reverse')}>
      {label}
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-[clamp(6px,2cqw,20px)]">
        {opp ? piles : prizes}
        <div className={cx('flex flex-col items-center gap-[clamp(8px,2.2cqw,22px)]', opp && 'flex-col-reverse')}>
          <div className="flex justify-center">{side.active ? card(side.active, true) : <EmptySlot big label="Activo" />}</div>
          <div className="flex flex-wrap justify-center gap-[clamp(4px,1.3cqw,12px)]">{bench}</div>
        </div>
        {opp ? prizes : piles}
      </div>
      {hand}
    </div>
  )
}

// ---------------------------------------------------------------- playmat
/** The full table at one step: both halves, the Stadium and what just happened. */
export function Playmat({ game, step, arts, onZoom, onDiscard }: { game: ParsedLog; step: Step; arts: Arts; onZoom: (name: string, m?: Mon) => void; onDiscard: (who: Who) => void }) {
  const b = step.board
  const turn = game.turns[step.turn]
  return (
    <div className="@container relative overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(ellipse_at_center,#14342b_0%,#0b1f1a_45%,#070f0d_100%)] p-[clamp(8px,2cqw,20px)] text-white shadow-inner" style={{ '--cw': 'clamp(36px, 8.6cqw, 92px)' } as CSSProperties}>
      <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:28px_28px]" />
      <div className="relative">
        <Half side={b.opp} who="opp" step={step} arts={arts} onZoom={onZoom} onDiscard={() => onDiscard('opp')} />
        <div className="my-[clamp(6px,1.6cqw,14px)] flex items-center gap-3">
          <div className="flex w-[calc(var(--cw)*1.6)] shrink-0 items-center gap-2">
            {b.stadium ? (
              <button type="button" className="w-[calc(var(--cw)*0.62)]" onClick={() => onZoom(b.stadium!)} title={`Estadio: ${b.stadium}`}>
                <Face name={b.stadium} art={artFor(arts, b.stadium)} className={cx(step.kind === 'stadium' && 'ph-glow')} />
              </button>
            ) : (
              <div className="aspect-[63/88] w-[calc(var(--cw)*0.62)] rounded-[7%] border border-dashed border-white/15" />
            )}
            <span className="min-w-0 text-[10px] leading-tight text-white/60">
              Estadio
              <span className="block truncate font-medium text-white">{b.stadium ?? '—'}</span>
            </span>
          </div>
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
          <span className={cx('shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold', turn?.who === 'me' ? 'border-sky-400/50 bg-sky-500/15 text-sky-200' : turn?.who === 'opp' ? 'border-rose-400/50 bg-rose-500/15 text-rose-200' : 'border-white/20 bg-white/5 text-white/80')}>{turn?.label ?? ''}</span>
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
          <div className="w-[calc(var(--cw)*1.6)] shrink-0 text-right">
            {step.ko.map((k, n) => (
              <span key={n} className="inline-flex items-center gap-1 rounded-md bg-rose-600/90 px-2 py-0.5 text-[11px] font-bold">
                <Skull className="size-3" /> KO {k.name}
              </span>
            ))}
          </div>
        </div>
        <Half side={b.me} who="me" step={step} arts={arts} onZoom={onZoom} onDiscard={() => onDiscard('me')} />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- scoreboard
/** One pip per Prize card taken. */
function Pips({ left, tone }: { left: number; tone: 'me' | 'opp' }) {
  return (
    <span className="flex gap-[3px] sm:gap-1" aria-label={`${6 - left} de 6 premios cogidos`}>
      {Array.from({ length: 6 }, (_, k) => (
        <span key={k} className={cx('h-2.5 w-1.5 rounded-sm sm:h-3 sm:w-2', k < 6 - left ? (tone === 'me' ? 'bg-sky-400' : 'bg-rose-400') : 'bg-white/10')} />
      ))}
    </span>
  )
}

/** Esports-style header: players, decks, prizes left and where we are. */
export function Scoreboard({ game, step, myIcons, oppIcons, result }: { game: ParsedLog; step: Step; myIcons: ReactNode; oppIcons: ReactNode; result: ReactNode }) {
  const b = step.board
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-xl border border-white/10 bg-slate-950 px-2 py-2 text-white sm:gap-3 sm:px-3">
      <div className="flex min-w-0 items-center gap-2">
        <span className="max-sm:hidden">{myIcons}</span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{game.player}</p>
          <div className="flex items-center gap-2">
            <Pips left={b.me.prizes} tone="me" />
          </div>
        </div>
      </div>
      <div className="text-center">
        <p className="num text-lg leading-none font-black">
          <span className="text-sky-300">{6 - b.me.prizes}</span>
          <span className="mx-1.5 text-white/30">–</span>
          <span className="text-rose-300">{6 - b.opp.prizes}</span>
        </p>
        <p className="mt-1 hidden text-[10px] tracking-wide text-white/50 uppercase sm:block">premios cogidos</p>
        <div className="mt-1">{result}</div>
      </div>
      <div className="flex min-w-0 items-center justify-end gap-2 text-right">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{game.opponent}</p>
          <div className="flex items-center justify-end gap-2">
            <Pips left={b.opp.prizes} tone="opp" />
          </div>
        </div>
        <span className="max-sm:hidden">{oppIcons}</span>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- turns and actions
/** One chip per turn with the prize score at its end. */
export function TurnStrip({ game, current, onGo }: { game: ParsedLog; current: number; onGo: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[aria-current="true"]')
    const box = ref.current
    if (el && box) box.scrollLeft = el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2
  }, [current])
  return (
    <div ref={ref} className="scrollbar-none flex gap-1 overflow-x-auto pb-1">
      {game.turns.map((t) => {
        const end = game.steps[t.last]?.board
        return (
          <button
            key={t.index}
            type="button"
            aria-current={t.index === current}
            onClick={() => onGo(t.first)}
            className={cx(
              'flex shrink-0 flex-col items-center justify-center rounded-lg border px-2 py-1 pointer-coarse:min-h-11 pointer-coarse:min-w-11 text-[10px] leading-tight transition',
              t.index === current ? 'border-accent bg-accent/15 text-fg' : 'border-line text-muted hover:border-line-strong',
              t.who === 'me' && 'border-b-sky-500',
              t.who === 'opp' && 'border-b-rose-500',
            )}
          >
            <span className="font-semibold">{t.who === null ? 'Prep.' : `${t.who === 'me' ? 'Yo' : 'Rival'} T${t.number}`}</span>
            {end && (
              <span className="num text-faint">
                {6 - end.me.prizes}–{6 - end.opp.prizes}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

const KIND_ICON: Record<StepKind, typeof Circle> = {
  setup: Flag,
  coin: Coins,
  turn: Flag,
  draw: ArrowUpFromLine,
  play: Hand,
  evolve: TrendingUp,
  attach: Zap,
  switch: Repeat,
  attack: Swords,
  ko: Skull,
  prize: Trophy,
  stadium: Building2,
  end: Flag,
  other: Circle,
}

/** The whole log as a feed, grouped by turn; the current action stays in view. */
export function ActionFeed({ game, current, notes, onGo }: { game: ParsedLog; current: number; notes: ReplayNote[]; onGo: (i: number) => void }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>(`[data-step="${current}"]`)
    const b = box.current
    if (el && b && (el.offsetTop < b.scrollTop || el.offsetTop + el.clientHeight > b.scrollTop + b.clientHeight)) b.scrollTop = el.offsetTop - b.clientHeight / 3
  }, [current])
  return (
    <div ref={box} className="relative max-h-[24rem] overflow-y-auto xl:max-h-[46rem]">
      {game.turns.map((t) => (
        <div key={t.index}>
          <p className={cx('sticky top-0 z-[1] border-b border-line bg-surface px-3 py-1 text-[11px] font-semibold', t.who === 'me' ? 'text-sky-600 dark:text-sky-300' : t.who === 'opp' ? 'text-rose-600 dark:text-rose-300' : 'text-muted')}>{t.label}</p>
          {game.steps.slice(t.first, t.last + 1).map((s) => {
            const Icon = KIND_ICON[s.kind]
            const marks = notes.filter((n) => n.step === s.i)
            const on = s.i === current
            if (s.kind === 'turn') return null
            return (
              <button key={s.i} data-step={s.i} type="button" onClick={() => onGo(s.i)} className={cx('flex w-full items-start gap-2 border-l-2 px-3 py-1 text-left text-xs transition pointer-coarse:min-h-11', on ? 'bg-accent/10 text-fg' : 'text-muted hover:bg-surface-2', s.who === 'me' ? 'border-sky-500' : s.who === 'opp' ? 'border-rose-500' : 'border-transparent')}>
                <Icon className={cx('mt-0.5 size-3.5 shrink-0', s.kind === 'ko' ? 'text-rose-500' : s.kind === 'attack' ? 'text-amber-500' : s.kind === 'prize' ? 'text-emerald-500' : 'text-faint')} />
                <span className="min-w-0 flex-1">
                  <span className={cx(on && 'font-medium')}>{s.line}</span>
                  {on &&
                    s.details.map((d, k) => (
                      <span key={k} className={cx('block text-[11px]', d.startsWith('•') ? 'pl-2 text-accent' : 'text-faint')}>
                        {d}
                      </span>
                    ))}
                </span>
                {marks.map((n, k) => (
                  <span key={k} className={cx('mt-1 size-2 shrink-0 rounded-full', NOTE_KINDS.find((x) => x.value === n.kind)?.cls)} />
                ))}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- dialogs
/** Big card with its state on the board. */
export function CardZoom({ name, mon, art, onClose }: { name: string; mon?: Mon; art: CardArt | null; onClose: () => void }) {
  return (
    <Modal open dirty={false} onClose={onClose} title={name}>
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        <div className="w-64 max-w-full shrink-0">{art?.big ? <img src={art.big} alt={name} referrerPolicy="no-referrer" className="w-full rounded-xl shadow-xl" /> : <Face name={name} art={art} />}</div>
        {mon && (
          <dl className="w-full space-y-2 text-sm">
            {art?.hp && (
              <div className="flex justify-between">
                <dt className="text-muted">PS</dt>
                <dd className="num font-semibold">
                  {Math.max(0, art.hp - mon.damage)}/{art.hp}
                </dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Daño</dt>
              <dd className="num font-semibold">{mon.damage}</dd>
            </div>
            <div>
              <dt className="text-muted">Energías ({mon.energy.length})</dt>
              <dd className="mt-1 flex flex-wrap gap-1">{mon.energy.length ? mon.energy.map((e, k) => <EnergyPip key={k} name={e} />) : '—'}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Herramientas</dt>
              <dd className="text-right">{mon.tools.join(', ') || '—'}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Evoluciona de</dt>
              <dd className="text-right">{mon.under.join(' → ') || '—'}</dd>
            </div>
          </dl>
        )}
      </div>
    </Modal>
  )
}

/** A discard pile, grouped with counts. */
export function DiscardView({ side, arts, onClose }: { side: Side; arts: Arts; onClose: () => void }) {
  const counts = new Map<string, number>()
  for (const c of side.discard) counts.set(c, (counts.get(c) ?? 0) + 1)
  return (
    <Modal open dirty={false} onClose={onClose} title={`Descarte de ${side.name} · ${side.discard.length}`}>
      {counts.size === 0 ? (
        <p className="text-sm text-muted">Vacío.</p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2">
          {[...counts].map(([c, n]) => (
            <li key={c} className="@container relative">
              <Face name={c} art={artFor(arts, c)} />
              {n > 1 && <span className="num absolute top-1 right-1 rounded bg-black/75 px-1 text-xs font-bold text-white">×{n}</span>}
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}
