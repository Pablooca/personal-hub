import { useMemo, useState, type ReactNode } from 'react'
import { BarChart3, ChevronDown } from 'lucide-react'
import { Button, Card, Empty, Segmented, Stat, cx } from '../../components/ui'
import {
  diceTally, emptyTally, extremes, groupTally, matchesOf, matchupMatrix, ownMons, played, recordText, rivalMons, tally, turnTally, winRate,
  type Match, type MonStats, type OwnMonStats, type Tally,
} from '../../lib/pokemon/stats'
import { natureLabel, parseTeam } from '../../lib/pokemon/team'
import type { PokemonGame, TcgDeck } from '../../lib/types'
import { useData } from '../../state/data'
import { ARCHETYPE } from './data'
import { OwnFilter, ownId, useOwnFilter } from './OwnFilter'
import { ReplayStatsSection } from './ReplayReport'
import { DeckIcons, SpeciesSprite, WinBar, fmtRate, heat } from './parts'

type Source = 'all' | 'tournament' | 'match'
const SOURCE_KEY = 'ph-pokemon-stats-source'
function readSource(): Source {
  try {
    const v = localStorage.getItem(SOURCE_KEY)
    return v === 'tournament' || v === 'match' ? v : 'all'
  } catch {
    return 'all'
  }
}

type Period = 'all' | 'year' | '90'
const inPeriod = (date: string, p: Period) => {
  if (p === 'all') return true
  const now = new Date()
  if (p === 'year') return date >= `${now.getFullYear()}-01-01`
  const from = new Date(now.getTime() - 90 * 86_400_000)
  return new Date(`${date}T12:00:00`) >= from
}

const Kpi = ({ label, t, icon }: { label: string; t: Tally; icon?: ReactNode }) => <Stat label={label} value={fmtRate(winRate(t))} hint={played(t) ? `${recordText(t)} · ${played(t)} ${played(t) === 1 ? 'enfrentamiento' : 'enfrentamientos'}` : 'Sin datos'} icon={icon} />

export function StatsPanel({ game }: { game: PokemonGame }) {
  const { data } = useData()
  const [period, setPeriod] = useState<Period>('all')
  const [source, setSourceState] = useState<Source>(readSource)
  const setSource = (v: Source) => {
    setSourceState(v)
    try {
      localStorage.setItem(SOURCE_KEY, v)
    } catch {
      /* ignore */
    }
  }
  const all = useMemo(() => matchesOf(data.tournaments, data.tournament_rounds, data.pokemon_matches).filter((m) => m.t.game === game), [data.tournaments, data.tournament_rounds, data.pokemon_matches, game])
  const both = all.some((m) => m.source === 'match') && all.some((m) => m.source === 'tournament')
  /** Everything in the period and source: what the decks or teams are compared with. */
  const wide = useMemo(() => all.filter((m) => inPeriod(m.t.date, period) && (!both || source === 'all' || m.source === source)), [all, period, source, both])
  const contexts = useMemo(() => all.map((m) => m.t), [all])
  const own = useOwnFilter(game, contexts)
  const { picked, setPicked } = own
  const ms = useMemo(() => (picked ? wide.filter((m) => ownId(game, m.t) === picked) : wide), [wide, picked, game])
  const replayed = useMemo(() => {
    const ids = new Set(ms.filter((m) => m.source === 'match').map((m) => m.t.id))
    return data.pokemon_matches.filter((m) => ids.has(m.id) && m.replays.length > 0)
  }, [ms, data.pokemon_matches])

  if (!all.length)
    return (
      <Empty icon={<BarChart3 className="size-6 text-faint" />}>
        <p>Las estadísticas aparecerán cuando registres rondas de torneo o partidas de {game.toUpperCase()}.</p>
      </Empty>
    )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <OwnFilter game={game} filter={own} />
        <Segmented value={period} onChange={setPeriod} options={[{ value: 'all', label: 'Siempre' }, { value: 'year', label: 'Este año' }, { value: '90', label: '90 días' }]} />
        {both && <Segmented value={source} onChange={setSource} options={[{ value: 'all', label: 'Todo' }, { value: 'tournament', label: 'Torneos' }, { value: 'match', label: 'Partidas sueltas' }]} />}
      </div>
      {!ms.length ? (
        <Empty>No hay nada con estos filtros.</Empty>
      ) : (
        <>
          <Global ms={ms} game={game} />
          {game === 'tcg' ? <TcgStats ms={ms} wide={wide} picked={picked} onPick={setPicked} /> : <VgcStats ms={ms} wide={wide} picked={picked} onPick={setPicked} />}
          {replayed.length > 0 && <ReplayStatsSection matches={replayed} />}
        </>
      )}
    </div>
  )
}

function Global({ ms, game }: { ms: Match[]; game: PokemonGame }) {
  const by = (f: (m: Match) => boolean) => tally(ms.filter(f))
  const turn = turnTally(ms)
  const dice = diceTally(ms)
  return (
    <section>
      <h2 className="mb-3 text-base font-semibold">Global</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Winrate" t={tally(ms)} />
        <Kpi label="BO1" t={by((m) => m.format === 'bo1')} />
        <Kpi label="BO3" t={by((m) => m.format === 'bo3')} />
        <Stat label="Torneos" value={new Set(ms.filter((m) => m.source === 'tournament').map((m) => m.t.id)).size} hint={`${new Set(ms.filter((m) => m.t.made_top_cut).map((m) => m.t.id)).size} con Top Cut`} />
      </div>
      <div className={cx('mt-3 grid grid-cols-1 gap-3', game === 'tcg' && 'lg:grid-cols-2')}>
        <Card title="Fase y formato">
          <WinBar label="Suizo · BO1" tally={by((m) => m.r.phase === 'swiss' && m.format === 'bo1')} />
          <WinBar label="Suizo · BO3" tally={by((m) => m.r.phase === 'swiss' && m.format === 'bo3')} />
          <WinBar label="Top Cut · BO1" tally={by((m) => m.r.phase === 'top_cut' && m.format === 'bo1')} />
          <WinBar label="Top Cut · BO3" tally={by((m) => m.r.phase === 'top_cut' && m.format === 'bo3')} />
          <div className="my-2 border-t border-line" />
          {ms.some((m) => m.source === 'match') && (
            <>
              <WinBar label="Partidas sueltas · BO1" tally={by((m) => m.source === 'match' && m.format === 'bo1')} />
              <WinBar label="Partidas sueltas · BO3" tally={by((m) => m.source === 'match' && m.format === 'bo3')} />
              <div className="my-2 border-t border-line" />
            </>
          )}
          <WinBar label="Torneos presenciales" tally={by((m) => m.t.mode === 'in_person')} />
          <WinBar label="Torneos online" tally={by((m) => m.t.mode === 'online')} />
        </Card>
        {game === 'tcg' && (
          <Card title="Dado y turno de salida">
            <WinBar label="Ganando el dado" tally={dice.won} />
            <WinBar label="Perdiendo el dado" tally={dice.lost} />
            <div className="my-2 border-t border-line" />
            <WinBar label="Saliendo 1.º" tally={turn.first} hint="Por partida" />
            <WinBar label="Saliendo 2.º" tally={turn.second} hint="Por partida" />
            <p className="mt-2 text-xs text-muted">
              {dice.rate === null ? 'Aún no has anotado el dado.' : `Has ganado el dado el ${fmtRate(dice.rate)} de las veces.`} El turno se cuenta por partida; el dado, por enfrentamiento.
            </p>
          </Card>
        )}
      </div>
    </section>
  )
}

// ----------------------------------------------------------------------- TCG
interface Scope {
  /** Only the chosen deck or team; `wide` has them all, to compare. */
  ms: Match[]
  wide: Match[]
  picked: string
  onPick: (id: string) => void
}

/** A deck or team to compare with the rest: choosing it filters the whole page. */
const PickRow = ({ on, name, onClick, children }: { on: boolean; name: string; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-pressed={on} aria-label={`${on ? 'Quitar el filtro de' : 'Ver solo'} ${name}`} onClick={onClick} className={cx('-mx-2 block w-[calc(100%+1rem)] rounded-lg px-2 text-left transition hover:bg-surface-2', on && 'bg-accent/10 ring-1 ring-accent/40')}>
    {children}
  </button>
)

function TcgStats({ ms, wide, picked, onPick }: Scope) {
  const { data } = useData()
  const decks = useMemo(() => [...groupTally(wide, (m) => m.t.deck_id ?? 'none').entries()].sort((a, b) => played(b[1]) - played(a[1])), [wide])
  const matrix = useMemo(() => matchupMatrix(ms), [ms])
  const deckOf = (id: string) => data.tcg_decks.find((d) => d.id === id)
  const deckName = (id: string) => deckOf(id)?.name ?? 'Sin mazo asignado'
  const name = (c: { id: string; name: string }) => ARCHETYPE.get(c.id)?.name ?? c.name
  const unknown = ms.filter((m) => !m.r.opponent_archetype).length

  return (
    <section>
      <h2 className="mb-3 text-base font-semibold">Por mazo</h2>
      <Card title="Rendimiento de mis mazos">
          {decks.map(([id, t]) => (
            <PickRow key={id} on={picked === id} name={deckName(id)} onClick={() => onPick(picked === id ? '' : id)}>
              <WinBar
                tally={t}
                label={
                  <>
                    <DeckIcons icons={deckOf(id)?.icons ?? []} size={28} label={deckName(id)} />
                    <span className="truncate">{deckName(id)}</span>
                  </>
                }
              />
            </PickRow>
          ))}
      </Card>

      <Card
        className="mt-3"
        title="Matriz de emparejamientos"
        bodyClass="p-0"
      >
        {matrix.cols.length ? (
          <>
            <MatchupGrid matrix={matrix} deckOf={deckOf} deckName={deckName} name={name} />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 py-2.5 text-xs text-muted">
              <Legend rate={15} label="Desfavorable" />
              <Legend rate={50} label="50 %" />
              <Legend rate={85} label="Favorable" />
              {unknown > 0 && <span>{unknown} sin mazo rival anotado no aparecen.</span>}
            </div>
          </>
        ) : (
          <p className="p-4 text-sm text-muted">{picked ? 'Con este mazo aún no has anotado ningún mazo rival.' : 'Anota el mazo del rival para ver la matriz.'}</p>
        )}
      </Card>
    </section>
  )
}

type Matrix = ReturnType<typeof matchupMatrix>
type Sort = 'played' | 'worst' | 'best'
const SORTS: { value: Sort; label: string }[] = [
  { value: 'best', label: 'Mejor récord primero' },
  { value: 'worst', label: 'Peor récord primero' },
  { value: 'played', label: 'Más jugados' },
]
/** About three rows on a wide screen (and on a phone); the rest behind "Ver todos". */
const SHOWN = 24
const PHONE_SHOWN = 12

/**
 * One small tile per rival deck, coloured by my win rate, wrapping in as many columns as fit.
 * My decks are a switch above instead of columns, and a tile opens its per-deck breakdown.
 */
function MatchupGrid({ matrix, deckOf, deckName, name }: { matrix: Matrix; deckOf: (id: string) => TcgDeck | undefined; deckName: (id: string) => string; name: (c: { id: string; name: string }) => string }) {
  const [sort, setSort] = useState<Sort>('best')
  const [mine, setMine] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  const many = matrix.rows.length > 1
  const row = many && mine ? matrix.rows.find((r) => r.deckId === mine) : undefined
  const tiles = useMemo(() => {
    const list = matrix.cols.flatMap((c) => {
      const t = row ? row.cells.get(c.key) : c.total
      return t ? [{ c, t }] : []
    })
    const rate = (x: { t: Tally }) => winRate(x.t) ?? 50
    if (sort === 'played') list.sort((a, b) => played(b.t) - played(a.t))
    if (sort === 'worst') list.sort((a, b) => rate(a) - rate(b) || played(b.t) - played(a.t))
    if (sort === 'best') list.sort((a, b) => rate(b) - rate(a) || played(b.t) - played(a.t))
    return list
  }, [matrix.cols, row, sort])
  const shown = all ? tiles : tiles.slice(0, SHOWN)
  const detail = open ? matrix.cols.find((c) => c.key === open) : undefined

  return (
    <div className="space-y-3 p-3">
      <div className="flex flex-wrap items-center gap-2">
        {many && (
          <div className="flex min-w-0 basis-full flex-wrap gap-1.5 sm:basis-0 sm:flex-1" role="group" aria-label="Con qué mazo mío">
            <DeckChip on={!mine} onClick={() => setMine('')} label="Todos mis mazos" t={undefined}>
              Todos
            </DeckChip>
            {matrix.rows.map((r) => (
              <DeckChip key={r.deckId} on={mine === r.deckId} onClick={() => setMine(mine === r.deckId ? '' : r.deckId)} label={`Solo con ${deckName(r.deckId)}`} t={r.total}>
                <DeckIcons icons={deckOf(r.deckId)?.icons ?? []} size={22} label={deckName(r.deckId)} />
              </DeckChip>
            ))}
          </div>
        )}
        <select className="field ml-auto h-8 w-auto py-0 text-xs pointer-coarse:h-11" aria-label="Ordenar rivales" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          {SORTS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-1 sm:grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] sm:gap-1.5">
        {shown.map(({ c, t }, i) => {
          const rate = winRate(t)
          return (
            <li key={c.key} className={!all && i >= PHONE_SHOWN ? 'max-sm:hidden' : undefined}>
              <button
                type="button"
                aria-pressed={open === c.key}
                onClick={() => setOpen(open === c.key ? null : c.key)}
                className={cx('flex h-full w-full flex-col items-center gap-0.5 rounded-lg px-1.5 py-1.5 text-center transition hover:ring-1 hover:ring-line-strong', open === c.key && 'ring-2 ring-accent')}
                style={{ background: heat(rate) }}
                title={`${name(c)}: ${recordText(t)} (${fmtRate(rate)})`}
              >
                <DeckIcons icons={c.icons} size={24} label={name(c)} />
                <span className="w-full truncate text-[10px] leading-tight sm:text-[11px]">{name(c)}</span>
                <span className="num text-sm leading-tight font-semibold">{fmtRate(rate)}</span>
                <span className="num text-[10px] leading-tight text-muted">{recordText(t)}</span>
              </button>
            </li>
          )
        })}
      </ul>

      {detail && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm" aria-live="polite">
          <span className="flex items-center gap-2 font-medium">
            <DeckIcons icons={detail.icons} size={24} label={name(detail)} /> {name(detail)}
          </span>
          <span className="num text-muted">
            Total {recordText(detail.total)} · {fmtRate(winRate(detail.total))}
          </span>
          {many &&
            matrix.rows.map((r) => {
              const t = r.cells.get(detail.key)
              return (
                t && (
                  <span key={r.deckId} className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5" style={{ background: heat(winRate(t)) }}>
                    <DeckIcons icons={deckOf(r.deckId)?.icons ?? []} size={20} label={deckName(r.deckId)} />
                    <span className="num text-xs">
                      {recordText(t)} · {fmtRate(winRate(t))}
                    </span>
                  </span>
                )
              )
            })}
        </div>
      )}

      {tiles.length > PHONE_SHOWN && (
        <Button size="sm" variant="ghost" className={tiles.length <= SHOWN ? 'sm:hidden' : undefined} onClick={() => setAll(!all)}>
          {all ? 'Ver menos' : `Ver los ${tiles.length} mazos rivales`}
        </Button>
      )}
    </div>
  )
}

function DeckChip({ on, onClick, label, t, children }: { on: boolean; onClick: () => void; label: string; t: Tally | undefined; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} aria-label={label} title={label} onClick={onClick} className={cx('inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs transition pointer-coarse:h-11', on ? 'border-accent bg-accent/10 font-medium' : 'border-line hover:bg-surface-2')}>
      {children}
      {t && <span className="num text-muted">{fmtRate(winRate(t))}</span>}
    </button>
  )
}

const Legend = ({ rate, label }: { rate: number; label: string }) => (
  <span className="inline-flex items-center gap-1.5">
    <span className="size-3 rounded" style={{ background: heat(rate) }} /> {label}
  </span>
)

// ----------------------------------------------------------------------- VGC
function VgcStats({ ms, wide, picked, onPick }: Scope) {
  const { data } = useData()
  const [side, setSide] = useState<'own' | 'rival'>('own')
  const [openMon, setOpenMon] = useState<string | null>(null)
  const teams = useMemo(() => [...groupTally(wide, (m) => m.t.team_id ?? 'none').entries()].sort((a, b) => played(b[1]) - played(a[1])), [wide])
  const own = useMemo(() => ownMons(ms), [ms])
  const rivals = useMemo(() => rivalMons(ms), [ms])
  const ext = useMemo(() => extremes(rivals), [rivals])
  const teamName = (id: string) => data.vgc_teams.find((t) => t.id === id)?.name ?? 'Sin equipo asignado'
  const sets = useMemo(() => {
    // Items and natures my Pokémon carry in the teams I played with.
    const used = new Set(ms.map((m) => m.t.team_id))
    const out = new Map<string, { items: Set<string>; natures: Set<string> }>()
    for (const t of data.vgc_teams)
      if (used.has(t.id))
        for (const m of parseTeam(t.paste).mons) {
          const s = out.get(m.species) ?? { items: new Set<string>(), natures: new Set<string>() }
          if (m.item) s.items.add(m.item)
          if (m.nature) s.natures.add(m.nature)
          out.set(m.species, s)
        }
    return out
  }, [ms, data.vgc_teams])

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Por equipo y Pokémon</h2>
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card title="Rendimiento por equipo">
          {teams.map(([id, t]) => {
            const team = data.vgc_teams.find((x) => x.id === id)
            return (
              <PickRow key={id} on={picked === id} name={teamName(id)} onClick={() => onPick(picked === id ? '' : id)}>
                <WinBar
                  tally={t}
                  label={
                    <span className="min-w-0">
                      <span className="block truncate">{teamName(id)}</span>
                      {team && (
                        <span className="flex -space-x-1.5">
                          {parseTeam(team.paste).mons.map((m, i) => (
                            <SpeciesSprite key={i} species={m.species} size={26} />
                          ))}
                        </span>
                      )}
                    </span>
                  }
                />
              </PickRow>
            )
          })}
        </Card>
        <Card title="Enfrentamientos contra Pokémon (mín. 2)">
          {ext.good.length || ext.bad.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Matchups title="Favorables" list={ext.good} />
              <Matchups title="Desfavorables" list={ext.bad} />
            </div>
          ) : (
            <p className="text-sm text-muted">Necesitas al menos dos enfrentamientos contra el mismo Pokémon.</p>
          )}
        </Card>
      </div>

      <Card
        className="mt-3"
        title="Por Pokémon"
        bodyClass="p-0"
        action={<Segmented value={side} onChange={setSide} options={[{ value: 'own', label: 'Míos' }, { value: 'rival', label: 'Rivales' }]} />}
      >
        <ul className="divide-y divide-line">
          {(side === 'own' ? own : rivals).map((m) => {
            const key = `${side}-${m.species}`
            const open = openMon === key
            return (
              <li key={key}>
                <button type="button" aria-expanded={open} onClick={() => setOpenMon(open ? null : key)} className="flex min-h-14 w-full items-center gap-3 px-4 py-1.5 text-left hover:bg-surface-2">
                  <SpeciesSprite species={m.species} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{m.species}</span>
                    <span className="block truncate text-xs text-muted">
                      {'usage' in m ? `Llevado ${played(m.record)} veces (${fmtRate(m.usage)})` : `Visto ${played(m.record)} veces${m.items[0] ? ` · ${m.items[0][0]}` : ''}`}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="num block text-sm font-semibold">{fmtRate(winRate(m.record))}</span>
                    <span className="num block text-xs text-muted">{recordText(m.record)}</span>
                  </span>
                  <ChevronDown className={cx('size-4 text-faint transition', open && 'rotate-180')} />
                </button>
                {open && <div className="border-t border-line bg-surface-2 px-4 py-3">{'usage' in m ? <OwnDetail m={m} set={sets.get(m.species)} /> : <RivalDetail m={m} />}</div>}
              </li>
            )
          })}
          {(side === 'own' ? own : rivals).length === 0 && <li className="p-4 text-sm text-muted">{side === 'own' ? 'Marca qué 4 Pokémon llevaste.' : 'Aún no has anotado Pokémon rivales.'}</li>}
        </ul>
      </Card>
    </section>
  )
}

const Matchups = ({ title, list }: { title: string; list: MonStats[] }) => (
  <div>
    <div className="eyebrow mb-1">{title}</div>
    {list.slice(0, 5).map((m) => (
      <WinBar
        key={m.species}
        tally={m.record}
        label={
          <>
            <SpeciesSprite species={m.species} size={28} /> <span className="truncate">{m.species}</span>
          </>
        }
      />
    ))}
    {!list.length && <p className="text-sm text-muted">Ninguno todavía.</p>}
  </div>
)

const Tags = ({ title, list, label = (s: string) => s }: { title: string; list: [string, number][]; label?: (s: string) => string }) => (
  <div>
    <div className="eyebrow mb-1">{title}</div>
    {list.length ? (
      <ul className="space-y-0.5 text-sm">
        {list.slice(0, 6).map(([k, n]) => (
          <li key={k} className="flex justify-between gap-2">
            <span className="truncate">{label(k)}</span> <span className="num text-muted">{n}</span>
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-sm text-muted">—</p>
    )}
  </div>
)

const RivalDetail = ({ m }: { m: MonStats }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
    <Tags title="Objetos" list={m.items} />
    <Tags title="Naturalezas" list={m.natures} label={natureLabel} />
    <Tags title="Movimientos" list={m.moves} />
  </div>
)

function OwnDetail({ m, set }: { m: OwnMonStats; set?: { items: Set<string>; natures: Set<string> } }) {
  const list = [...m.versus.entries()].sort((a, b) => played(b[1]) - played(a[1]) || (winRate(b[1]) ?? 0) - (winRate(a[1]) ?? 0)).slice(0, 12)
  return (
    <div className="space-y-3">
      {set && (
        <p className="text-sm">
          <span className="text-muted">Objetos:</span> {[...set.items].join(', ') || '—'} · <span className="text-muted">Naturalezas:</span> {[...set.natures].map(natureLabel).join(', ') || '—'}
        </p>
      )}
      <div className="eyebrow">Frente a cada Pokémon rival</div>
      <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
        {list.map(([species, t]) => (
          <WinBar
            key={species}
            tally={t ?? emptyTally()}
            label={
              <>
                <SpeciesSprite species={species} size={28} /> <span className="truncate">{species}</span>
              </>
            }
          />
        ))}
        {!list.length && <p className="text-sm text-muted">Sin Pokémon rivales anotados.</p>}
      </div>
    </div>
  )
}
