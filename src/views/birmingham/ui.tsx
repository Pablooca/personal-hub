import type { ReactNode } from 'react'
import { cx } from '../../components/ui'
import { versionTag } from '../../lib/pokemon/family'
import type { MetaDeck } from '../../lib/pokemon/meta'
import type { TcgDeck } from '../../lib/types'
import { Combobox, DeckIcons } from '../pokemon/parts'
import { LIGHT_CLS } from './shared'

export const deckLabel = (d: TcgDeck) => `${d.name}${d.version && !/\bv\d+$/i.test(d.name) ? ` · ${versionTag(d)}` : ''}`

export function DeckSelect({ decks, value, onChange, label = 'Mi lista' }: { decks: TcgDeck[]; value: string; onChange: (id: string) => void; label?: string }) {
  return (
    <select className="field" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Elige una lista…</option>
      {decks.map((d) => (
        <option key={d.id} value={d.id}>
          {deckLabel(d)}
        </option>
      ))}
    </select>
  )
}

export function ArchetypePicker({ decks, value, onChange, label = 'Arquetipo', placeholder = 'Busca entre todo el meta…' }: { decks: MetaDeck[]; value: string; onChange: (id: string) => void; label?: string; placeholder?: string }) {
  return <Combobox label={label} value={value} onChange={onChange} placeholder={placeholder} options={decks.map((d) => ({ value: d.id, label: d.name, icon: <DeckIcons icons={d.icons} size={20} /> }))} />
}

/** A KPI tile: big number, label and a hint line. */
export function Kpi({ label, value, hint, tone, strong, children }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'good' | 'bad' | 'warn'; strong?: boolean; children?: ReactNode }) {
  return (
    <div className={cx('min-w-0 rounded-xl border p-3', strong ? 'border-accent/50 bg-accent/5' : 'border-line bg-surface')}>
      <div className="eyebrow truncate">{label}</div>
      <div className={cx('num font-semibold tracking-tight', strong ? 'text-3xl' : 'text-2xl', tone === 'good' && 'text-emerald-600 dark:text-emerald-400', tone === 'bad' && 'text-rose-600 dark:text-rose-400', tone === 'warn' && 'text-amber-600 dark:text-amber-400')}>{value}</div>
      {hint && <div className="mt-0.5 text-[11px] leading-snug text-muted">{hint}</div>}
      {children}
    </div>
  )
}

export function Light({ value, label }: { value: keyof typeof LIGHT_CLS; label?: string }) {
  const text = { green: 'Viable', amber: 'En el límite', red: 'Por debajo' }[value]
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span className={cx('size-2.5 rounded-full', LIGHT_CLS[value])} aria-hidden />
      {label ?? text}
    </span>
  )
}

/** Thin horizontal bar (0–100). */
export function Bar({ value, className, tone = 'accent' }: { value: number; className?: string; tone?: 'accent' | 'good' | 'bad' | 'muted' }) {
  const color = { accent: 'bg-accent', good: 'bg-emerald-500', bad: 'bg-rose-500', muted: 'bg-line-strong' }[tone]
  return (
    <span className={cx('block h-1.5 overflow-hidden rounded-full bg-surface-2', className)}>
      <span className={cx('block h-full rounded-full', color)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </span>
  )
}
