import { useMemo, useState, type ReactNode } from 'react'
import { AlertTriangle, Columns3, Plus, Settings2, Trash2, Trophy } from 'lucide-react'
import { Button, Card, Segmented, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import { familyOf } from '../../lib/pokemon/family'
import { CAUSE_LABELS, KEY_SHARE, MATCHUP_MIN, SAMPLE_TARGET, blindSpots, consistencyIndex, coverage, ladderShares, light, n3, rate3, selfDefeatRate, weekOf, type BlindSpot } from '../../lib/pokemon/training'
import type { GameCause, TcgDeck, TestingStatus } from '../../lib/types'
import { useData } from '../../state/data'
import { DeckIcons, RESULT_STYLES } from '../pokemon/parts'
import { useBirmingham, type Evaluation } from './context'
import { listDiff, openingOf } from './deckMath'
import { pct, rec3Text, rivalOf } from './shared'
import { Bar, DeckSelect, Kpi, Light, deckLabel } from './ui'

const STATUS: { value: TestingStatus; label: string }[] = [
  { value: 'active', label: 'Activo' },
  { value: 'paused', label: 'En pausa' },
  { value: 'discarded', label: 'Descartado' },
  { value: '', label: 'Fuera' },
]

const CAUSES = Object.entries(CAUSE_LABELS) as [Exclude<GameCause, ''>, string][]
const SELF = new Set<GameCause>(['brick', 'mulligan', 'misplay'])

/** Testing pool: the decks in rotation, one click to pick the one under test, and their status. */
export function PoolBar({ compare, onCompare }: { compare?: boolean; onCompare?: (v: boolean) => void }) {
  const { data, update } = useData()
  const { deckId, setDeckId } = useBirmingham()
  const [manage, setManage] = useState(false)
  const pool = data.tcg_decks.filter((d) => d.testing === 'active')
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-2">
        <span className="eyebrow px-1">Testing pool</span>
        {pool.length === 0 && <span className="text-xs text-muted">Ningún mazo activo: márcalos en «Gestionar».</span>}
        {pool.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={!compare && d.id === deckId}
            onClick={() => (setDeckId(d.id), onCompare?.(false))}
            className={cx('flex min-h-9 items-center gap-1.5 rounded-lg border px-2 text-sm transition pointer-coarse:min-h-11', !compare && d.id === deckId ? 'border-accent bg-accent/10 font-semibold' : 'border-line hover:border-line-strong')}
          >
            <DeckIcons icons={d.icons} size={20} /> {deckLabel(d)}
          </button>
        ))}
        <span className="ml-auto flex items-center gap-1">
          {onCompare && pool.length > 1 && (
            <Button size="sm" variant={compare ? 'primary' : 'ghost'} onClick={() => onCompare(!compare)}>
              <Columns3 className="size-4" /> Comparativa
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => setManage((x) => !x)} aria-expanded={manage}>
            <Settings2 className="size-4" /> Gestionar
          </Button>
        </span>
      </div>
      {manage && (
        <Card title="Mazos del pool" bodyClass="p-0">
          {!data.tcg_decks.length ? (
            <p className="p-4 text-sm text-muted">Registra tus listas en Pokémon → Mazos (te preguntará si es una versión nueva de otra).</p>
          ) : (
            <ul className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0">
              {data.tcg_decks.map((d) => (
                <li key={d.id} className="flex items-center gap-2 border-line px-4 py-2 sm:border-b">
                  <DeckIcons icons={d.icons} size={22} />
                  <span className="min-w-0 flex-1 truncate text-sm">{deckLabel(d)}</span>
                  <select className="field w-32 py-1 text-xs" aria-label={`Estado de ${d.name}`} value={d.testing ?? ''} onChange={(e) => void update('tcg_decks', d.id, { testing: e.target.value as TestingStatus })}>
                    {STATUS.map((x) => (
                      <option key={x.value} value={x.value}>
                        {x.label}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  )
}

/** Deep analysis of the deck under test: Day 2 KPIs, blind spots, ladder vs meta, causes, volume. */
export function TrainingPanel({ onRegister }: { onRegister: () => void }) {
  const { data } = useData()
  const { deckId, setDeckId, family, setFamily, evaluate } = useBirmingham()
  const deck = data.tcg_decks.find((d) => d.id === deckId) ?? null
  const pool = data.tcg_decks.filter((d) => d.testing === 'active')
  if (!data.tcg_decks.length) return <p className="text-sm text-muted">Registra tus listas en Pokémon → Mazos para empezar a entrenar.</p>
  return (
    <div className="space-y-4">
      <PoolBar />
      <div className="flex flex-wrap items-center gap-2">
        {!pool.some((d) => d.id === deckId) && (
          <div className="w-64">
            <DeckSelect decks={data.tcg_decks} value={deckId} onChange={setDeckId} />
          </div>
        )}
        <Segmented<'v' | 'f'>
          value={family ? 'f' : 'v'}
          onChange={(v) => setFamily(v === 'f')}
          options={[
            { value: 'v', label: 'Solo esta versión' },
            { value: 'f', label: 'Toda la familia' },
          ]}
        />
        <Button variant="primary" className="ml-auto" onClick={onRegister}>
          <Plus className="size-4" /> Registrar partida
        </Button>
      </div>
      {deck && <Cockpit ev={evaluate(deck)} deck={deck} onRegister={onRegister} />}
    </div>
  )
}

// ---------------------------------------------------------------- one candidate
function Cockpit({ ev, deck, onRegister }: { ev: Evaluation; deck: TcgDeck; onRegister: () => void }) {
  const { meta, shares, need, rounds, from } = useBirmingham()
  const s = ev.stats
  if (s.games === 0) return <NoGames deck={deck} from={from} onRegister={onRegister} />
  const blind = blindSpots(shares, s)
  const cov = coverage(shares, s)
  const firstWr = rate3(s.first)
  const secondWr = rate3(s.second)
  const coin = firstWr !== null && secondWr !== null && n3(s.first) >= 8 && n3(s.second) >= 8 && Math.abs(firstWr - secondWr) >= 5 ? (firstWr > secondWr ? 'Ir primero' : 'Ir segundo') : null
  const self = selfDefeatRate(s)
  const cons = consistencyIndex(s)
  const lt = light(ev.mc.day2 * 100, meta.conv)

  return (
    <div className="space-y-4">
      {!ev.archetype && (
        <p className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-sm">
          <AlertTriangle className="size-4 shrink-0 text-amber-600" /> «{deck.name}» no tiene arquetipo del meta: los cálculos usan solo tus partidas. Asígnalo en Pokémon → Mazos.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Kpi strong label="Probabilidad real de Day 2" value={pct(ev.mc.day2 * 100)} hint={<><Light value={lt} /> · {rounds} rondas, {need}+ pts · cómodo ({need + 3}+): {pct(ev.mc.comfy * 100, 0)}</>} />
        <Kpi label="True Tournament WR" value={pct(ev.trueWr)} tone={ev.trueWr >= 52 ? 'good' : ev.trueWr < 48 ? 'bad' : undefined} hint={`Ladder sin ponderar: ${pct(ev.rawWr)} · ${s.games} partidas`} />
        <Kpi label="Índice de consistencia" value={pct(cons, 0)} tone={cons === null ? undefined : cons >= 90 ? 'good' : cons < 80 ? 'bad' : 'warn'} hint="Partidas no perdidas por brick, mulligan o misplay" />
        <Kpi label="Tasa de auto-derrota" value={pct(self, 0)} tone={self === null ? undefined : self <= 25 ? 'good' : self >= 45 ? 'bad' : 'warn'} hint={s.taggedLosses ? `${s.selfLosses} de ${s.taggedLosses} derrotas etiquetadas` : 'Etiqueta la causa de tus derrotas'} />
        <Kpi label="1.º vs 2.º" value={<span className="text-xl">{pct(firstWr, 0)} / {pct(secondWr, 0)}</span>} hint={coin ? `Al ganar la moneda: ${coin}` : `${rec3Text(s.first)} primero · ${rec3Text(s.second)} segundo`} />
        <Kpi label="Muestra" value={`${s.games}/${SAMPLE_TARGET}`} hint={`Cubre el ${pct(cov, 0)} del meta con ${MATCHUP_MIN}+ partidas`}>
          <Bar className="mt-1.5" value={(s.games / SAMPLE_TARGET) * 100} tone={s.games >= SAMPLE_TARGET ? 'good' : 'accent'} />
        </Kpi>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <BlindSpots spots={blind} games={s.games} deck={deck} />
        <LadderVsMeta ev={ev} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Causes ev={ev} />
        <Volume deck={deck} />
        <Recent deck={deck} />
      </div>
    </div>
  )
}

/** Training starts from zero: no statistic until the first game is registered. */
function NoGames({ deck, from, onRegister }: { deck: TcgDeck; from: string; onRegister: () => void }) {
  const o = openingOf(deck.list_text)
  return (
    <Card>
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <p className="text-base font-semibold">Sin partidas con {deckLabel(deck)} desde el {fmtDay(from)}</p>
        <p className="max-w-xl text-sm text-muted">El entreno empieza de cero: las estadísticas (probabilidad de Day 2, winrate, consistencia, 1.º/2.º, puntos ciegos) aparecen con tu primera partida registrada. Las partidas anteriores siguen contando en Pokémon, no aquí.</p>
        <p className="text-xs text-faint">De la lista (no depende de partidas): {pct(o.chance * 100, 0)} de abrir con algún Básico ({o.basics} en el mazo).</p>
        <Button variant="primary" onClick={onRegister}>
          <Plus className="size-4" /> Registrar partida
        </Button>
      </div>
    </Card>
  )
}
const fmtDay = (d: string) => (d === '2000-01-01' ? 'el principio' : `${d.slice(8)}/${d.slice(5, 7)}`)

// ---------------------------------------------------------------- blind spots
function BlindSpots({ spots, games, deck }: { spots: BlindSpot[]; games: number; deck: TcgDeck }) {
  const { meta } = useBirmingham()
  if (!spots.length)
    return (
      <Card title="Puntos ciegos">
        <p className="text-sm text-muted">Tienes {MATCHUP_MIN}+ partidas contra todos los arquetipos con más del {KEY_SHARE} % del meta.</p>
      </Card>
    )
  return (
    <Card title={`Puntos ciegos · ${spots.length}`} bodyClass="p-0">
      <ul className="divide-y divide-line">
        {spots.slice(0, 6).map((b) => {
          const d = meta.decks.find((x) => x.id === b.id)!
          return (
            <li key={b.id} className="flex items-center gap-2 px-4 py-2 text-sm">
              <DeckIcons icons={d.icons} size={22} />
              <span className="min-w-0 flex-1">
                {b.games === 0 ? (
                  <>
                    Llevas {games} partidas con {deck.name} y aún no te has cruzado contra <b>{d.name}</b>, que es un {pct(b.share)} del meta real.
                  </>
                ) : (
                  <>
                    Solo {b.games} {b.games === 1 ? 'partida' : 'partidas'} contra <b>{d.name}</b> ({pct(b.share)} del meta): te faltan {MATCHUP_MIN - b.games}.
                  </>
                )}
              </span>
            </li>
          )
        })}
      </ul>
      {spots.length > 6 && <p className="px-4 pb-2 text-xs text-muted">Y {spots.length - 6} más. Si no salen en ladder, búscalos con amigos o repasa su ficha en Fichas.</p>}
    </Card>
  )
}

// ---------------------------------------------------------------- ladder vs tournament meta
function LadderVsMeta({ ev }: { ev: Evaluation }) {
  const { file, meta, shares, ms } = useBirmingham()
  const ladder = ladderShares(ev.stats)
  // Decks outside the meta (typed by hand) keep their own name and icons.
  const outside = new Map<string, { id: string; name: string; icons: string[] }>()
  for (const m of ms) {
    const r = m.t.game === 'tcg' ? rivalOf(file, m.r) : null
    if (r && ladder.has(r.rival)) outside.set(r.rival, { id: r.rival, name: r.rivalName, icons: r.rivalIcons })
  }
  const ids = [...new Set([...meta.decks.slice(0, 8).map((d) => d.id), ...[...ladder].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => id)])]
  const rows = ids.map((id) => ({ d: meta.decks.find((x) => x.id === id) ?? outside.get(id)!, real: shares.get(id) ?? 0, mine: ladder.get(id) ?? 0, rec: ev.stats.byRival.get(id) })).filter((r) => r.d)
  const max = Math.max(...rows.map((r) => Math.max(r.real, r.mine)), 1)
  return (
    <Card title="Ladder vs meta real de torneo" bodyClass="p-0">
      <div className="grid grid-cols-[minmax(0,1fr)_5.5rem_3.6rem] gap-x-3 border-b border-line px-4 py-1.5 text-[11px] text-muted sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_4rem_4rem]">
        <span>Arquetipo</span>
        <span className="max-sm:hidden">
          <span className="text-accent">■</span> torneo · <span className="text-amber-500">■</span> tu ladder
        </span>
        <span className="text-right">Torneo / tú</span>
        <span className="text-right max-sm:hidden">Récord</span>
      </div>
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.d.id} className="grid grid-cols-[minmax(0,1fr)_5.5rem_3.6rem] items-center gap-x-3 px-4 py-1.5 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_4rem_4rem]">
            <span className="flex min-w-0 items-center gap-1.5">
              <DeckIcons icons={r.d.icons} size={20} /> <span className="truncate">{r.d.name}</span>
            </span>
            <span className="space-y-0.5 max-sm:hidden">
              <Bar value={(r.real / max) * 100} />
              <span className="block h-1.5 overflow-hidden rounded-full bg-surface-2">
                <span className="block h-full rounded-full bg-amber-500" style={{ width: `${(r.mine / max) * 100}%` }} />
              </span>
            </span>
            <span className="num text-right text-xs sm:hidden">
              {Math.round(r.real)} / {Math.round(r.mine)} %
            </span>
            <span className="num text-right text-xs max-sm:hidden">
              {Math.round(r.real)} / {Math.round(r.mine)} %
            </span>
            <span className="num text-right text-xs text-muted max-sm:hidden">{r.rec ? rec3Text(r.rec) : '—'}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

// ---------------------------------------------------------------- losses by cause
function Causes({ ev }: { ev: Evaluation }) {
  const s = ev.stats
  const max = Math.max(1, ...Object.values(s.causes))
  return (
    <Card title={`Derrotas por causa · ${s.losses}`}>
      {!s.taggedLosses ? (
        <p className="text-sm text-muted">Etiqueta la causa al registrar cada derrota para medir la fiabilidad de la lista.</p>
      ) : (
        <ul className="space-y-1.5">
          {CAUSES.map(([k, label]) => (
            <li key={k} className="grid grid-cols-[7rem_minmax(0,1fr)_1.5rem] items-center gap-2 text-sm">
              <span className={cx(SELF.has(k) ? 'text-rose-700 dark:text-rose-300' : 'text-muted')}>{label}</span>
              <Bar value={(s.causes[k] / max) * 100} tone={SELF.has(k) ? 'bad' : 'muted'} />
              <span className="num text-right">{s.causes[k]}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

// ---------------------------------------------------------------- volume
function Volume({ deck }: { deck: TcgDeck }) {
  const { data } = useData()
  const { family, from, ms } = useBirmingham()
  const ids = new Set(family ? familyOf(data.tcg_decks, deck.id).map((d) => d.id) : [deck.id])
  // Ladder games and tournament rounds alike.
  const games = ms.filter((m) => m.t.game === 'tcg' && m.t.deck_id && ids.has(m.t.deck_id) && m.t.date >= from).map((m) => ({ date: m.t.date }))
  const today = toDateKey(new Date())
  const weeks = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(`${weekOf(today)}T12:00:00Z`)
    d.setUTCDate(d.getUTCDate() - 7 * (5 - i))
    return d.toISOString().slice(0, 10)
  })
  const per = new Map(weeks.map((w) => [w, 0]))
  for (const g of games) {
    const w = weekOf(g.date)
    if (per.has(w)) per.set(w, per.get(w)! + 1)
  }
  const max = Math.max(1, ...per.values())
  const left = Math.max(1, Math.round((Date.parse('2027-01-24T12:00:00Z') - Date.parse(`${today}T12:00:00Z`)) / 86400000))
  const need = Math.max(0, SAMPLE_TARGET - games.length)
  return (
    <Card title="Volumen">
      <div className="flex h-20 items-end gap-1.5">
        {weeks.map((w) => (
          <div key={w} className="flex flex-1 flex-col items-center gap-1">
            <span className="num text-[10px] text-muted">{per.get(w) || ''}</span>
            <span className="w-full rounded-t bg-accent/70" style={{ height: `${(per.get(w)! / max) * 52 + 2}px` }} />
            <span className="num text-[10px] text-faint">{w.slice(8)}/{w.slice(5, 7)}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-sm">{need ? <>Te faltan <b>{need}</b> partidas para la muestra de {SAMPLE_TARGET}: unas <b>{Math.ceil(need / left)}</b> al día hasta cerrar la lista (24 de enero).</> : <>Muestra completa: {games.length} partidas.</>}</p>
    </Card>
  )
}

function Recent({ deck }: { deck: TcgDeck }) {
  const { data, remove } = useData()
  const { file, family, from } = useBirmingham()
  const ids = new Set(family ? familyOf(data.tcg_decks, deck.id).map((d) => d.id) : [deck.id])
  const recent = data.pokemon_matches.filter((m) => m.game === 'tcg' && m.deck_id && ids.has(m.deck_id) && m.date >= from).sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)).slice(0, 6)
  return (
    <Card title="Últimas partidas" bodyClass="p-0">
      {!recent.length ? (
        <p className="p-4 text-sm text-muted">Aún no hay partidas con esta lista desde que empezó el entreno.</p>
      ) : (
        <ul className="divide-y divide-line">
          {recent.map((m) => (
            <li key={m.id} className="flex items-center gap-2 px-4 py-1.5 text-sm">
              <span className={cx('grid size-7 shrink-0 place-items-center rounded-lg border text-xs font-bold', RESULT_STYLES[m.result].cls)}>{RESULT_STYLES[m.result].short}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{rivalOf(file, m).rivalName || 'Rival'}</span>
                <span className="block truncate text-[11px] text-faint">
                  {m.date.slice(8)}/{m.date.slice(5, 7)} · {m.format.toUpperCase()}
                  {m.went_first !== null ? ` · ${m.went_first ? '1.º' : '2.º'}` : ''}
                  {m.cause ? ` · ${CAUSE_LABELS[m.cause as Exclude<GameCause, ''>]}` : ''}
                </span>
              </span>
              <button type="button" aria-label="Borrar partida" className="grid size-8 place-items-center rounded-lg text-faint hover:text-rose-600 pointer-coarse:size-11" onClick={() => void remove('pokemon_matches', m.id)}>
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

// ---------------------------------------------------------------- comparison
export function CompareTable({ decks }: { decks: TcgDeck[] }) {
  const { evaluate, meta, shares, need, rounds, from } = useBirmingham()
  const evs = useMemo(() => decks.map((d) => evaluate(d)), [decks, evaluate])
  const played = evs.filter((e) => e.stats.games > 0)
  const best = [...played].sort((a, b) => b.mc.day2 - a.mc.day2)
  const [top, second] = best
  const thin = played.filter((e) => e.stats.games < SAMPLE_TARGET / 2)
  const verdict =
    !top
      ? `Aún no hay partidas con los mazos del pool desde el ${fmtDay(from)}. El veredicto y las estadísticas aparecen en cuanto registres las primeras.`
      : second && top.mc.day2 - second.mc.day2 < 0.03
        ? `Empate técnico entre ${top.deck.name} y ${second.deck.name} (${pct(top.mc.day2 * 100)} frente a ${pct(second.mc.day2 * 100)}). Decide por los puntos ciegos y por la consistencia.`
        : `${top.deck.name} es el candidato con más opciones de Day 2: ${pct(top.mc.day2 * 100)}${second ? `, ${pct((top.mc.day2 - second.mc.day2) * 100)} más que ${second.deck.name}` : ''}.`
  // Without games there is nothing to show but what comes from the list itself.
  const row = (label: string, cell: (e: Evaluation) => ReactNode, hint?: string, fromList = false) => (
    <tr className="border-t border-line">
      <th scope="row" className="py-2 pr-3 text-left text-xs font-medium text-muted">
        {label}
        {hint && <span className="block text-[10px] font-normal text-faint">{hint}</span>}
      </th>
      {evs.map((e) => (
        <td key={e.deck.id} className="num px-2 py-2 text-right text-sm">
          {fromList || e.stats.games > 0 ? cell(e) : <span className="text-faint">—</span>}
        </td>
      ))}
    </tr>
  )
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2 rounded-xl border border-accent/40 bg-accent/5 p-3 text-sm">
        <Trophy className="mt-0.5 size-4 shrink-0 text-accent" />
        <span>
          <b>Veredicto:</b> {verdict}
          {thin.length > 0 && <span className="text-muted"> Ojo: {thin.map((e) => e.deck.name).join(', ')} {thin.length === 1 ? 'tiene' : 'tienen'} menos de {SAMPLE_TARGET / 2} partidas; su probabilidad se apoya sobre todo en los datos del meta.</span>}
        </span>
      </div>
      <Card bodyClass="overflow-x-auto p-3">
        <table className="w-full min-w-[32rem]">
          <thead>
            <tr>
              <th className="text-left text-xs font-medium text-muted">{rounds} rondas · {need}+ pts</th>
              {evs.map((e) => (
                <th key={e.deck.id} className="px-2 pb-2 text-right">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                    <DeckIcons icons={e.deck.icons} size={20} /> <span className="max-w-32 truncate">{deckLabel(e.deck)}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {row('Probabilidad de Day 2', (e) => (
              <span className="inline-flex items-center justify-end gap-2 font-semibold">
                <Light value={light(e.mc.day2 * 100, meta.conv)} label="" /> {pct(e.mc.day2 * 100)}
              </span>
            ))}
            {row('Day 2 cómodo', (e) => pct(e.mc.comfy * 100), `${need + 3}+ puntos`)}
            {row('True Tournament WR', (e) => pct(e.trueWr), 'ponderado por el Day 1')}
            {row('WR en ladder', (e) => `${pct(e.rawWr, 0)} (${rec3Text(e.stats.all)})`)}
            {row('Partidas', (e) => (
              <span className="inline-block w-24">
                {e.stats.games}/{SAMPLE_TARGET}
                <Bar className="mt-1" value={(e.stats.games / SAMPLE_TARGET) * 100} tone={e.stats.games >= SAMPLE_TARGET ? 'good' : 'accent'} />
              </span>
            ), `desde el ${fmtDay(from)}`, true)}
            {row('Consistencia', (e) => pct(consistencyIndex(e.stats), 0), 'sin brick, mulligan ni misplay')}
            {row('Auto-derrotas', (e) => pct(selfDefeatRate(e.stats), 0), 'de las derrotas etiquetadas')}
            {row('Básico en mano inicial', (e) => { const o = openingOf(e.deck.list_text); return `${pct(o.chance * 100, 0)} (${o.basics})` }, 'de la lista, no de partidas', true)}
            {row('1.º / 2.º', (e) => `${pct(rate3(e.stats.first), 0)} / ${pct(rate3(e.stats.second), 0)}`)}
            {row('Volatilidad', (e) => e.volatility.toLocaleString('es-ES', { maximumFractionDigits: 1 }), 'dispersión de emparejamientos')}
            {row('Puntos ciegos', (e) => {
              const b = blindSpots(shares, e.stats)
              return (
                <span title={b.map((x) => meta.decks.find((d) => d.id === x.id)?.name).join(', ')} className={cx(b.length > 3 ? 'text-rose-600 dark:text-rose-400' : b.length ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400')}>
                  {b.length ? `${b.length}: ${b.slice(0, 2).map((x) => meta.decks.find((d) => d.id === x.id)?.name).join(', ')}${b.length > 2 ? '…' : ''}` : 'ninguno'}
                </span>
              )
            })}
          </tbody>
        </table>
      </Card>
      <VersionChanges decks={decks} />
      <p className="text-xs text-muted">Semáforo: verde con 1,5 veces la conversión media del campo ({pct(meta.conv)}) o más, ámbar por encima de la media, rojo por debajo. La probabilidad sale de 10 000 torneos simulados contra el meta esperado, con tus partidas mezcladas con los datos reales del emparejamiento (el meta pesa como 12 partidas; un BO1 vale medio BO3).</p>
    </div>
  )
}

/** What each candidate changed against its parent version (Cocinada n vs n-1). */
function VersionChanges({ decks }: { decks: TcgDeck[] }) {
  const { data } = useData()
  const rows = decks.map((d) => ({ d, parent: data.tcg_decks.find((p) => p.id === d.parent_id) ?? null })).filter((r) => r.parent)
  if (!rows.length) return null
  return (
    <Card title="Cambios respecto a la versión anterior">
      <ul className="space-y-2">
        {rows.map(({ d, parent }) => {
          const diff = listDiff(parent!.list_text, d.list_text)
          return (
            <li key={d.id} className="text-sm">
              <span className="font-semibold">{deckLabel(d)}</span> <span className="text-muted">vs {deckLabel(parent!)}</span>
              <div className="mt-1 flex flex-wrap gap-1">
                {diff.length ? (
                  diff.map((x) => {
                    const n = x.after - x.before
                    return (
                      <span key={x.name} className={cx('num rounded px-1.5 py-0.5 text-[11px] font-medium', n > 0 ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300')}>
                        {n > 0 ? '+' : '−'}
                        {Math.abs(n)} {x.name}
                      </span>
                    )
                  })
                ) : (
                  <span className="text-xs text-muted">Misma lista</span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
