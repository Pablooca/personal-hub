import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Search } from 'lucide-react'
import { Badge, Button, Segmented, cx } from '../../components/ui'
import { TIER_LABELS, fieldWin, outcome, velocity, type MetaDeck, type Tier } from '../../lib/pokemon/meta'
import { useBirmingham } from './context'
import { DeckIcons } from '../pokemon/parts'
import { pct } from './shared'

type Sort = 'p1' | 'd1' | 'd2' | 'conv' | 'win' | 'field' | 'name' | 'vel'
type Band = 'all' | 'big' | 'mid' | 'rogue'
const BANDS: { value: Band; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'big', label: '> 5 %' },
  { value: 'mid', label: '1–5 %' },
  { value: 'rogue', label: '< 1 % · Rogue' },
]
export const TIER_CLS: Record<Tier, string> = {
  tier1: 'border-violet-500/40 bg-violet-500/10 text-violet-800 dark:text-violet-300',
  tier2: 'border-sky-500/40 bg-sky-500/10 text-sky-800 dark:text-sky-300',
  tier3: 'border-line-strong bg-surface-2 text-muted',
  sleeper: 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300',
  rogue: 'border-line bg-surface text-faint',
}
const SHOWN = 25

/** Every archetype of the format with Day 1 / Day 2 share, conversion, win rate and win rate expected against the field. */
export function MetaTable() {
  const { file, meta } = useBirmingham()
  const vel = useMemo(() => velocity(file, meta.scope), [file, meta.scope])
  const [q, setQ] = useState('')
  const [band, setBand] = useState<Band>('all')
  const [sort, setSort] = useState<{ key: Sort; desc: boolean }>({ key: 'p1', desc: true })
  const [all, setAll] = useState(false)

  const field = useMemo(() => {
    const shares = new Map(meta.decks.map((d) => [d.id, d.p1]))
    return new Map(meta.decks.map((d) => [d.id, d.w + d.l + d.t >= 30 ? fieldWin(new Map(meta.decks.map((r) => [r.id, outcome(file, meta.scope, d, r.id)])), shares) : null]))
  }, [file, meta])

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    const list = meta.decks.filter((d) => (!term || d.name.toLowerCase().includes(term)) && (band === 'all' || (band === 'big' ? d.p1 > 5 : band === 'mid' ? d.p1 >= 1 && d.p1 <= 5 : d.p1 < 1)))
    const val = (d: MetaDeck): number | string => (sort.key === 'name' ? d.name : sort.key === 'field' ? (field.get(d.id) ?? -1) : sort.key === 'vel' ? (vel.get(d.id)?.delta ?? 0) : d[sort.key])
    return list.sort((a, b) => {
      const x = val(a)
      const y = val(b)
      const c = typeof x === 'string' ? x.localeCompare(y as string) : x - (y as number)
      return sort.desc ? -c : c
    })
  }, [meta, q, band, sort, field, vel])

  const head = (key: Sort, label: string, cls = '') => (
    <button type="button" onClick={() => setSort((s) => ({ key, desc: s.key === key ? !s.desc : key !== 'name' }))} className={cx('inline-flex items-center justify-end gap-0.5 font-semibold hover:text-fg pointer-coarse:min-h-11', sort.key === key && 'text-fg', cls)}>
      {label}
      {sort.key === key && (sort.desc ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />)}
    </button>
  )
  const shown = all ? rows : rows.slice(0, SHOWN)
  const cols = 'grid grid-cols-[minmax(0,1fr)_3.6rem_3.6rem_3.2rem] sm:grid-cols-[minmax(0,1fr)_4.6rem_4.2rem_4.2rem_4rem_4.2rem_4.6rem_5.6rem_5.5rem] items-center gap-x-2'

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
          <input className="field pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Buscar entre ${meta.decks.length} arquetipos`} aria-label="Buscar arquetipo" />
        </label>
        <Segmented value={band} onChange={setBand} options={BANDS} />
      </div>
      <div className={cx(cols, 'border-b border-line pb-1.5 text-right text-[11px] text-muted')}>
        {head('name', 'Arquetipo', 'justify-start text-left')}
        {head('p1', 'Proyección')}
        {head('d1', 'Day 1')}
        <span className="max-sm:hidden">{head('d2', 'Day 2')}</span>
        {head('conv', 'Conv.')}
        <span className="max-sm:hidden">{head('win', 'Win %')}</span>
        <span className="max-sm:hidden">{head('field', 'vs campo')}</span>
        <span className="max-sm:hidden">{head('vel', 'Velocity')}</span>
        <span className="text-left max-sm:hidden">Etiqueta</span>
      </div>
      <ul className="divide-y divide-line">
        {shown.map((d) => {
          const f = field.get(d.id)
          return (
            <li key={d.id} className={cx(cols, 'num py-1.5 text-right text-sm')}>
              <span className="flex min-w-0 items-center gap-2 text-left">
                <DeckIcons icons={d.icons} size={26} />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{d.name}</span>
                  <span className="block text-[11px] text-faint sm:hidden">
                    {TIER_LABELS[d.tier]} · {pct(d.win)} · {d.players} jug.
                  </span>
                  <span className="block text-[11px] text-faint max-sm:hidden">{d.players} jugadores</span>
                </span>
              </span>
              <span className="font-semibold">{pct(d.p1, d.p1 < 1 ? 2 : 1)}</span>
              <span>{pct(d.d1, d.d1 < 1 ? 2 : 1)}</span>
              <span className="max-sm:hidden">{pct(d.d2, d.d2 < 1 ? 2 : 1)}</span>
              <span className={cx(d.conv >= meta.conv * 1.2 ? 'font-semibold text-emerald-700 dark:text-emerald-400' : d.conv < meta.conv * 0.75 && 'text-rose-700 dark:text-rose-400')}>{pct(d.conv, 0)}</span>
              <span className="max-sm:hidden">{pct(d.win)}</span>
              <span className="max-sm:hidden">{f === null || f === undefined ? '—' : pct(f)}</span>
              <span className="max-sm:hidden">
                <Trend v={vel.get(d.id)} />
              </span>
              <span className="text-left max-sm:hidden">
                <Badge className={TIER_CLS[d.tier]}>{TIER_LABELS[d.tier]}</Badge>
              </span>
            </li>
          )
        })}
      </ul>
      {rows.length > SHOWN && (
        <Button size="sm" variant="ghost" className="mt-2" onClick={() => setAll((x) => !x)}>
          {all ? 'Ver menos' : `Ver los ${rows.length} arquetipos`}
        </Button>
      )}
      <p className="mt-3 text-xs text-muted">
        Proyección: uso esperado en Birmingham, con cada torneo pesando la mitad por cada 3 semanas de antigüedad respecto al último (es lo que usan Day 2, Impacto y Entreno). Day 1 y Day 2: cuota real de jugadores de todos los torneos sumados. Conv.: de los que lo jugaron, cuántos pasaron a Day 2 (media {pct(meta.conv)}). Win %: empates como un tercio de victoria, como Limitless Labs. vs campo: winrate esperado contra el meta de Day 1 con los emparejamientos reales (con 10+ partidas). Velocity: uso en el último torneo menos la media de los anteriores (en puntos), con la evolución torneo a torneo. Tier 1: 5 % o más con conversión en la media; Sleeper: 20+ jugadores y un 20 % más de conversión que la media; Rogue: menos del 1 %.
      </p>
    </div>
  )
}

function Trend({ v }: { v: { series: number[]; delta: number } | undefined }) {
  if (!v || v.series.length < 2) return <>—</>
  const max = Math.max(...v.series, 0.1)
  const pts = v.series.map((x, i) => `${(i / (v.series.length - 1)) * 36},${14 - (x / max) * 12}`).join(' ')
  return (
    <span className="inline-flex items-center justify-end gap-1">
      <svg width="36" height="16" aria-hidden className="shrink-0">
        <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.5" className={v.delta > 0.3 ? 'text-emerald-500' : v.delta < -0.3 ? 'text-rose-500' : 'text-faint'} />
      </svg>
      <span className={cx('text-xs', v.delta > 0.3 ? 'text-emerald-600 dark:text-emerald-400' : v.delta < -0.3 && 'text-rose-600 dark:text-rose-400')}>
        {v.delta > 0 ? '+' : ''}
        {v.delta.toLocaleString('es-ES', { maximumFractionDigits: 1 })}
      </span>
    </span>
  )
}
