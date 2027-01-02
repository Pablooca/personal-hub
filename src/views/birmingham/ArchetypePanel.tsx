import { useEffect, useMemo, useState } from 'react'
import { Copy, ExternalLink, Loader2 } from 'lucide-react'
import { Badge, Button, Card, Segmented, cx } from '../../components/ui'
import { CORE, TECH, builds, cardBreakdown, roundHalfDown, eventUrl, listUrl, games, matchups, overall, ranked, record, techImpact, toPtcgl, winRate, type CardRow, type RoundRes, type StudyFile, type StudyList } from '../../lib/pokemon/archetypeStudy'
import type { DeckCard, DeckSection, ParsedDeck } from '../../lib/pokemon/deck'
import { DeckContents } from '../pokemon/Decks'
import { useToast } from '../../state/toast'
import { META } from '../pokemon/data'
import { DeckIcons } from '../pokemon/parts'
import { Bar, Kpi } from './ui'
import { PrintChips, PrintCompare } from './PrintCompare'
import { pct } from './shared'

// ------------------------------------------------------------------ data
let cached: StudyFile | null = null
function useStudy(): StudyFile | null {
  const [file, setFile] = useState<StudyFile | null>(cached)
  useEffect(() => {
    if (!file) void import('../../data/pokemon/lucario.json').then((m) => setFile((cached = m.default as unknown as StudyFile)))
  }, [file])
  return file
}

type Source = 'all' | 'regional' | 'online'
type Variant = 'all' | string
const SECTION_LABEL: Record<DeckSection, string> = { pokemon: 'Pokémon', trainer: 'Entrenadores', energy: 'Energías' }
const RES_CLS: Record<RoundRes, string> = {
  W: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  L: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  T: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
}
const wr = (x: { w: number; l: number; t: number }) => pct(winRate(x) === null ? null : winRate(x)! * 100)
const wrTone = (v: number | null) => (v === null ? 'muted' : v >= 0.55 ? 'good' : v < 0.45 ? 'bad' : 'accent')

/** Study of the archetype I will play in Birmingham, from every list on Limitless in the current format. */
export function ArchetypePanel() {
  const file = useStudy()
  const [source, setSource] = useState<Source>('all')
  const [variant, setVariant] = useState<Variant>('all')

  const lists = useMemo(() => {
    if (!file) return []
    const kind = new Map(file.events.map((e) => [e.id, e.kind]))
    return file.lists.filter((l) => (source === 'all' || kind.get(l.ev) === source) && (variant === 'all' || l.variant === variant))
  }, [file, source, variant])

  if (!file)
    return (
      <div className="grid place-items-center py-16 text-muted">
        <Loader2 className="size-5 animate-spin" />
      </div>
    )

  const variants = [...new Set(file.lists.map((l) => l.variant))]
  const regional = file.events.filter((e) => e.kind === 'regional')
  const online = file.events.filter((e) => e.kind === 'online')
  const total = overall(lists)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented<Source>
          value={source}
          onChange={setSource}
          options={[
            { value: 'all', label: 'Todo' },
            { value: 'regional', label: 'Presencial' },
            { value: 'online', label: 'Online' },
          ]}
        />
        <Segmented<Variant>
          value={variant}
          onChange={setVariant}
          options={[{ value: 'all', label: 'Ambas versiones' }, ...variants.map((v) => ({ value: v, label: <span className="inline-flex items-center gap-1"><DeckIcons icons={file.decks[v]?.icons ?? []} size={18} />{file.decks[v]?.name ?? v}</span> }))]}
        />
      </div>
      <p className="text-xs text-muted">
        Formato {file.format} · {regional.map((e) => e.name).join(', ')} (Limitless Labs, todos los jugadores Máster) y {online.length} torneos online de 50+ jugadores con listas públicas (play.limitlesstcg.com) · actualizado {file.updated.split('-').reverse().join('/')}
      </p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Kpi label="Listas" value={lists.length} hint={`${lists.filter((l) => regional.some((e) => e.id === l.ev)).length} presenciales · ${lists.filter((l) => online.some((e) => e.id === l.ev)).length} online`} />
        <Kpi label="Rondas" value={games(total)} hint={`${record(total)} (V-D-E), sin byes`} />
        <Kpi label="Win rate" value={wr(total)} hint="Empate = media victoria" tone={wrTone(winRate(total)) === 'good' ? 'good' : wrTone(winRate(total)) === 'bad' ? 'bad' : undefined} strong />
        <Kpi label="Top cut / Day 2" value={`${lists.filter((l) => l.stage === 'top').length} / ${lists.filter((l) => l.stage === 'day2' || (l.stage === 'top' && regional.some((e) => e.id === l.ev))).length}`} hint="Day 2 solo existe en presencial" />
      </div>

      {lists.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">No hay listas con estos filtros.</p>
        </Card>
      ) : (
        <>
          <Breakdown lists={lists} />
          <Matrix lists={lists} file={file} />
          <BestLists lists={lists} file={file} />
        </>
      )}
    </div>
  )
}

// ------------------------------------------------------- 1 · card breakdown
function Breakdown({ lists }: { lists: StudyList[] }) {
  const rows = useMemo(() => cardBreakdown(lists), [lists])
  // The same breakdown among the lists that made Day 2 or the top cut: which print the best players chose.
  const best = useMemo(() => new Map(cardBreakdown(lists.filter((l) => l.stage)).map((r) => [r.name, r])), [lists])
  const [compare, setCompare] = useState<CardRow | null>(null)
  const core = rows.filter((r) => r.share >= CORE)
  const techs = rows.filter((r) => r.share >= TECH && r.share < CORE)
  const ace = rows.filter((r) => META.aceSpecs.includes(r.name))
  const aceTotal = ace.reduce((a, r) => a + r.lists, 0)
  return (
    <Card title={<>1 · Cartas del arquetipo <span className="font-normal text-muted">· {lists.length} listas</span></>}>
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="min-w-0">
          <h3 className="mb-1 text-sm font-semibold">Esqueleto (en ≥ 75 % de las listas)</h3>
          <p className="mb-2 text-xs text-muted">Lo que juega casi todo el mundo. «Moda» es el número de copias más habitual y en qué parte de las listas que la juegan. Debajo de cada carta, su versión exacta (set y número): si hay varias, pulsa para compararlas.</p>
          <CardTable rows={core} onOpen={setCompare} />
        </div>
        <div className="min-w-0 space-y-5">
          {ace.length > 0 && (
            <div>
              <h3 className="mb-1 text-sm font-semibold">ACE SPEC elegida</h3>
              <ul className="space-y-1.5">
                {ace
                  .sort((a, b) => b.lists - a.lists)
                  .map((r) => (
                    <li key={r.name} className="grid grid-cols-[minmax(0,1fr)_5rem_3.2rem] items-center gap-2 text-sm">
                      <span className="truncate">{r.name}</span>
                      <Bar value={(r.lists / aceTotal) * 100} />
                      <span className="num text-right text-xs text-muted">{pct((r.lists / aceTotal) * 100, 0)}</span>
                    </li>
                  ))}
              </ul>
              <p className="mt-1 text-[11px] text-faint">Sobre las {aceTotal} listas que llevan ACE SPEC.</p>
            </div>
          )}
        </div>
      </div>
      <div className="mt-6">
        <h3 className="mb-1 text-sm font-semibold">Variantes y techs (15–74 %)</h3>
        <p className="mb-2 text-xs text-muted">Win rate de las listas que juegan la carta frente a las que no, la diferencia en puntos y el rival contra el que más se nota (mín. 8 rondas por lado). Es correlación con resultados reales, no prueba de causa.</p>
        <TechTable rows={techs} lists={lists} onOpen={setCompare} />
      </div>
      <Builds lists={lists} />
      {compare && <PrintCompare row={compare} best={best.get(compare.name) ?? null} onClose={() => setCompare(null)} />}
    </Card>
  )
}

function CardTable({ rows, onOpen }: { rows: CardRow[]; onOpen: (r: CardRow) => void }) {
  return (
    <div className="text-sm">
      <div className="grid grid-cols-[minmax(0,1fr)_4.5rem_3.2rem_4.6rem] gap-2 border-b border-line pb-1 text-[11px] font-semibold text-faint uppercase">
        <span>Carta</span>
        <span className="text-right">En listas</span>
        <span className="text-right">Media</span>
        <span className="text-right">Moda</span>
      </div>
      {(['pokemon', 'trainer', 'energy'] as DeckSection[]).map((sec) => {
        const list = rows.filter((r) => r.section === sec)
        if (!list.length) return null
        return (
          <div key={sec}>
            <p className="mt-2 text-[11px] font-semibold tracking-wide text-faint uppercase">{SECTION_LABEL[sec]}</p>
            {list.map((r) => (
              <div key={r.name} className="grid grid-cols-[minmax(0,1fr)_4.5rem_3.2rem_4.6rem] items-center gap-2 py-0.5">
                <span className="min-w-0">
                  <span className="block truncate" title={r.name}>
                    {r.name}
                  </span>
                  <PrintChips row={r} onOpen={() => onOpen(r)} />
                </span>
                <span className="num text-right text-xs">{pct(r.share * 100, 0)}</span>
                <span className="num text-right text-xs text-muted">{roundHalfDown(r.avg)}</span>
                <span className="num text-right text-xs text-muted" title={Object.entries(r.counts).sort((a, b) => Number(b[0]) - Number(a[0])).map(([c, n]) => `${c} copias: ${n} listas`).join('\n')}>
                  {r.mode} · {pct(r.modeShare * 100, 0)}
                </span>
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

const TECH_COLS = 'grid grid-cols-[minmax(0,1fr)_3.4rem_4rem] sm:grid-cols-[minmax(0,1fr)_3.8rem_3.2rem_4rem_4rem_4rem] lg:grid-cols-[minmax(0,1fr)_3.8rem_3.2rem_4.2rem_4.2rem_4rem_minmax(0,16rem)] items-center gap-x-3'

function TechTable({ rows, lists, onOpen }: { rows: CardRow[]; lists: StudyList[]; onOpen: (r: CardRow) => void }) {
  return (
    <div className="text-sm">
      <div className={cx(TECH_COLS, 'border-b border-line pb-1 text-[11px] font-semibold text-faint uppercase')}>
        <span>Carta</span>
        <span className="text-right">En listas</span>
        <span className="hidden text-right sm:block">Moda</span>
        <span className="text-right">Con ella</span>
        <span className="hidden text-right sm:block">Sin ella</span>
        <span className="hidden text-right sm:block">Dif.</span>
        <span className="hidden lg:block">Donde más se nota</span>
      </div>
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <TechRow key={r.name} row={r} lists={lists} onOpen={() => onOpen(r)} />
        ))}
      </ul>
    </div>
  )
}

function TechRow({ row, lists, onOpen }: { row: CardRow; lists: StudyList[]; onOpen: () => void }) {
  const { decks } = useStudy()!
  const t = useMemo(() => techImpact(lists, row.name), [lists, row.name])
  const a = winRate(t.with)
  const b = winRate(t.without)
  const diff = a !== null && b !== null ? (a - b) * 100 : null
  const tone = diff === null ? 'text-faint' : diff >= 2 ? 'text-emerald-600 dark:text-emerald-400' : diff <= -2 ? 'text-rose-600 dark:text-rose-400' : 'text-muted'
  const signed = diff === null ? '—' : `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}`
  return (
    <li className={cx(TECH_COLS, 'py-1.5')}>
      <span className="min-w-0">
        <span className="block truncate" title={row.name}>
          {row.name}
        </span>
        <PrintChips row={row} onOpen={onOpen} />
      </span>
      <span className="num text-right text-xs">{pct(row.share * 100, 0)}</span>
      <span className="num hidden text-right text-xs text-muted sm:block">{row.mode}</span>
      <span className="num text-right text-xs" title={record(t.with)}>
        <span className="font-semibold">{wr(t.with)}</span>
        <span className={cx('block text-[10px] sm:hidden', tone)}>{signed} pts</span>
      </span>
      <span className="num hidden text-right text-xs text-muted sm:block" title={record(t.without)}>
        {wr(t.without)}
      </span>
      <span className={cx('num hidden text-right text-xs font-semibold sm:block', tone)}>{signed}</span>
      <span className="hidden min-w-0 items-center gap-1.5 text-xs text-muted lg:flex">
        {t.best ? (
          <>
            <DeckIcons icons={decks[t.best.deck]?.icons ?? []} size={18} />
            <span className="truncate" title={`${decks[t.best.deck]?.name}: ${wr(t.best.with)} con ella (${games(t.best.with)} rondas) frente a ${wr(t.best.without)} sin ella (${games(t.best.without)})`}>
              {decks[t.best.deck]?.name ?? t.best.deck} <span className="num">{wr(t.best.with)} vs {wr(t.best.without)}</span>
            </span>
          </>
        ) : (
          <span className="text-faint">—</span>
        )}
      </span>
    </li>
  )
}

// ------------------------------------------------------- the 3 builds
function Builds({ lists }: { lists: StudyList[] }) {
  const file = useStudy()!
  const groups = useMemo(() => builds(lists, 3), [lists])
  const [at, setAt] = useState('0')
  const g = groups[Number(at)] ?? groups[0]
  const copy = useCopy(g?.rep ?? lists[0])
  if (!g) return null
  const e = file.events.find((x) => x.id === g.rep.ev)
  const rec = overall(g.lists)
  const m = g.rep
  return (
    <div className="mt-6 border-t border-line pt-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Las {groups.length} formas de construirlo</h3>
        <Segmented value={at} onChange={setAt} options={groups.map((x, i) => ({ value: String(i), label: `Mazo ${i + 1} · ${pct(x.share * 100, 0)}` }))} />
      </div>
      <p className="mb-3 text-xs text-muted">Todas las listas agrupadas por parecido en sus 60 cartas. De cada grupo se muestra una lista real, no inventada: la más típica del grupo entre las que llegaron a Day 2 o al Top (si no hay, entre las de mejor récord).</p>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Kpi label="Listas" value={g.lists.length} hint={`${pct(g.share * 100, 0)} de las listas`} />
        <Kpi label="Win rate" value={wr(rec)} hint={record(rec)} tone={wrTone(winRate(rec)) === 'good' ? 'good' : wrTone(winRate(rec)) === 'bad' ? 'bad' : undefined} />
        <Kpi label="Day 2 / Top" value={g.lists.filter((l) => l.stage).length} hint="Listas que llegaron" />
        <Kpi label="Qué lo distingue" value={<span className="text-sm">{g.marks.length ? '' : '—'}</span>}>
          <ul className="mt-0.5 space-y-0.5 text-[11px] leading-snug">
            {g.marks.map((x) => (
              <li key={x.name} className={x.diff > 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}>
                {x.diff > 0 ? 'Más' : 'Menos'} {x.name} <span className="num">({x.diff > 0 ? '+' : '−'}{roundHalfDown(Math.abs(x.diff))})</span>
              </li>
            ))}
          </ul>
        </Kpi>
      </div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          Lista de <b className="text-fg">{m.player}</b> · {e?.name} · {m.place ? `${m.place}.º · ` : ''}
          {m.w}-{m.l}-{m.t}
        </p>
        <div className="flex gap-1.5">
          <Button size="sm" variant="primary" onClick={() => void copy()}>
            <Copy className="size-3.5" /> Copiar para PTCGL
          </Button>
          {e && (
            <a href={listUrl(e, m.pid)} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-medium text-muted hover:text-fg pointer-coarse:h-11">
              <ExternalLink className="size-3.5" /> Limitless
            </a>
          )}
        </div>
      </div>
      <DeckContents key={m.id} deck={parsedOf(m)} mode="cards" />
    </div>
  )
}

// ---------------------------------------------------------- 2 · matchups
function Matrix({ lists, file }: { lists: StudyList[]; file: StudyFile }) {
  const rows = useMemo(() => matchups(lists), [lists])
  const [min, setMin] = useState<'10' | '1'>('10')
  const shown = rows.filter((r) => games(r) >= Number(min))
  const total = rows.reduce((a, r) => a + games(r), 0)
  return (
    <Card
      title={<>2 · Matchups contra el meta <span className="font-normal text-muted">· {total} rondas con rival identificado</span></>}
      action={<Segmented<'10' | '1'> value={min} onChange={setMin} options={[{ value: '10', label: '10+ rondas' }, { value: '1', label: 'Todos' }]} />}
      bodyClass="p-0"
    >
      <p className="px-4 pt-3 text-xs text-muted">Todas las rondas de estas listas, por rival y ordenadas por frecuencia. Win rate con empate = media victoria. Con menos de 30 rondas el porcentaje aún baila mucho.</p>
      <div className="px-4 pb-3 text-sm">
        <div className="grid grid-cols-[minmax(0,1fr)_3rem_5.5rem_3.8rem] items-center gap-2 border-b border-line py-2 text-[11px] font-semibold text-faint uppercase sm:grid-cols-[minmax(0,1fr)_3.5rem_3.5rem_6rem_8rem_4rem]">
          <span>Rival</span>
          <span className="text-right">Rondas</span>
          <span className="hidden text-right sm:block">% meta</span>
          <span className="text-right">V-D-E</span>
          <span className="hidden sm:block" />
          <span className="text-right">Win %</span>
        </div>
        <ul className="divide-y divide-line">
          {shown.map((r) => {
            const v = winRate(r)
            return (
              <li key={r.deck} className="grid grid-cols-[minmax(0,1fr)_3rem_5.5rem_3.8rem] items-center gap-2 py-1.5 sm:grid-cols-[minmax(0,1fr)_3.5rem_3.5rem_6rem_8rem_4rem]">
                <span className="flex min-w-0 items-center gap-2">
                  <DeckIcons icons={file.decks[r.deck]?.icons ?? []} size={24} />
                  <span className="truncate">{file.decks[r.deck]?.name ?? r.deck}</span>
                </span>
                <span className="num text-right">{games(r)}</span>
                <span className="num hidden text-right text-xs text-muted sm:block">{pct((games(r) / total) * 100)}</span>
                <span className="num text-right text-xs text-muted">{record(r)}</span>
                <Bar value={(v ?? 0) * 100} tone={wrTone(v)} className="hidden sm:block" />
                <span className={cx('num text-right font-semibold', v !== null && v >= 0.55 && 'text-emerald-600 dark:text-emerald-400', v !== null && v < 0.45 && 'text-rose-600 dark:text-rose-400')}>{wr(r)}</span>
              </li>
            )
          })}
        </ul>
      </div>
    </Card>
  )
}

// -------------------------------------------------------- 3 · best lists
const SHOWN = 12
function BestLists({ lists, file }: { lists: StudyList[]; file: StudyFile }) {
  const best = useMemo(() => ranked(lists, file.events), [lists, file.events])
  const [all, setAll] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const open = best.find((l) => l.id === openId) ?? best[0]
  const ev = new Map(file.events.map((e) => [e.id, e]))
  const shown = all ? best : best.slice(0, SHOWN)
  return (
    <Card title={<>3 · Listas con mejores resultados <span className="font-normal text-muted">· top cut, Day 2 y posición</span></>}>
      <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="min-w-0">
          <ul className="max-h-[34rem] space-y-1 overflow-y-auto pr-1" aria-label="Listas">
            {shown.map((l) => {
              const e = ev.get(l.ev)
              return (
                <li key={l.id}>
                  <button type="button" onClick={() => setOpenId(l.id)} aria-pressed={open?.id === l.id} className={cx('flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition pointer-coarse:min-h-11', open?.id === l.id ? 'border-accent bg-accent/10' : 'border-line hover:border-line-strong')}>
                    <DeckIcons icons={file.decks[l.variant]?.icons ?? []} size={22} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-sm">
                        <span className="truncate font-medium">{l.player}</span>
                        {l.stage === 'top' && <Badge className="border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300">Top</Badge>}
                        {l.stage === 'day2' && <Badge className="border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300">Day 2</Badge>}
                      </span>
                      <span className="block truncate text-[11px] text-faint">
                        {l.place ? `${l.place}.º · ` : ''}
                        {l.w}-{l.l}-{l.t} · {e?.name ?? l.ev}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          {best.length > SHOWN && (
            <button type="button" className="mt-2 min-h-9 text-sm font-medium text-accent hover:underline pointer-coarse:min-h-11" onClick={() => setAll((x) => !x)}>
              {all ? 'Ver solo las mejores' : `Ver las ${best.length} listas`}
            </button>
          )}
        </div>
        {open && <ListDetail key={open.id} list={open} file={file} />}
      </div>
    </Card>
  )
}

/** A study list in the shape of the deck viewer. */
function parsedOf(list: StudyList): ParsedDeck {
  const cards: DeckCard[] = list.cards.map(([count, name, set, number, section]) => ({ count, name, set, number, section }))
  const counts = { pokemon: 0, trainer: 0, energy: 0 }
  for (const c of cards) counts[c.section] += c.count
  return { cards, counts, total: counts.pokemon + counts.trainer + counts.energy, errors: [], warnings: [], valid: true }
}

function useCopy(list: StudyList) {
  const toast = useToast()
  return async () => {
    try {
      await navigator.clipboard.writeText(toPtcgl(list.cards))
      toast('success', 'Lista copiada en formato PTCGL')
    } catch {
      toast('error', 'No se ha podido copiar la lista')
    }
  }
}

function ListDetail({ list, file }: { list: StudyList; file: StudyFile }) {
  const e = file.events.find((x) => x.id === list.ev)
  const copy = useCopy(list)
  const played = list.rounds.filter((r) => !r.bye)
  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold">
            {list.player} <span className="text-xs font-normal text-muted">{list.country}</span>
          </p>
          <p className="text-xs text-muted">
            {e ? (
              <a href={eventUrl(e)} target="_blank" rel="noreferrer" className="hover:underline">
                {e.name}
              </a>
            ) : null}{' '}
            · {e?.date.split('-').reverse().join('/')} · {e?.players} jugadores · {list.place ? `${list.place}.º` : 'sin posición'} · {list.w}-{list.l}-{list.t}
          </p>
        </div>
        <div className="flex gap-1.5">
          <Button size="sm" variant="primary" onClick={() => void copy()}>
            <Copy className="size-3.5" /> Copiar para PTCGL
          </Button>
          <a href={e ? listUrl(e, list.pid) : '#'} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-medium text-muted hover:text-fg pointer-coarse:h-11">
            <ExternalLink className="size-3.5" /> Limitless
          </a>
        </div>
      </div>

      <DeckContents deck={parsedOf(list)} mode="cards" />

      <div>
        <p className="mb-1 text-[11px] font-semibold tracking-wide text-faint uppercase">
          Rondas · <span className="num">{record(overall([list]))}</span>
        </p>
        {played.length === 0 ? (
          <p className="text-sm text-muted">Limitless no tiene sus rondas.</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {list.rounds.map((r, k) => (
              <li key={k} className="flex items-center gap-2 px-2.5 py-1.5 text-sm">
                <span className="num w-8 shrink-0 text-xs text-muted">R{r.r}</span>
                {r.bye ? (
                  <span className="text-xs text-muted">{r.res === 'W' ? 'Bye' : 'Sin rival: inscripción tardía (derrota)'}</span>
                ) : (
                  <>
                    <DeckIcons icons={r.deck ? (file.decks[r.deck]?.icons ?? []) : []} size={22} />
                    <span className="min-w-0 flex-1 truncate">
                      {r.deck ? (file.decks[r.deck]?.name ?? r.deck) : 'Mazo sin identificar'}
                      <span className="ml-1.5 text-xs text-faint">{r.opp}</span>
                    </span>
                    {r.oid && e && (
                      <a href={listUrl(e, r.oid)} target="_blank" rel="noreferrer" aria-label={`Lista de ${r.opp} en Limitless`} className="grid size-7 shrink-0 place-items-center rounded text-faint hover:text-fg pointer-coarse:size-11">
                        <ExternalLink className="size-3.5" />
                      </a>
                    )}
                    {r.score && <span className="num shrink-0 text-xs text-muted">{r.score}</span>}
                    <span className={cx('grid size-6 shrink-0 place-items-center rounded border text-xs font-bold', RES_CLS[r.res])}>{r.res}</span>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
