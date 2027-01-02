import { Minus, Plus } from 'lucide-react'

/** Mulligans taken by me and by the rival: two small steppers. */
export function Mulligans({ mine, rival, onMine, onRival }: { mine: number; rival: number; onMine: (n: number) => void; onRival: (n: number) => void }) {
  return (
    <div>
      <span className="label">Mulligans</span>
      <div className="flex flex-wrap gap-2">
        <Stepper label="Yo" value={mine} onChange={onMine} />
        <Stepper label="Rival" value={rival} onChange={onRival} />
      </div>
    </div>
  )
}

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  const btn = 'grid size-8 pointer-coarse:size-11 place-items-center rounded-lg text-muted transition hover:bg-surface hover:text-fg disabled:opacity-40'
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-line px-1 py-0.5" role="group" aria-label={`Mulligans: ${label.toLowerCase()}`}>
      <span className="px-1.5 text-xs text-muted">{label}</span>
      <button type="button" className={btn} aria-label={`Un mulligan menos (${label.toLowerCase()})`} disabled={value <= 0} onClick={() => onChange(Math.max(0, value - 1))}>
        <Minus className="size-3.5" />
      </button>
      <span className="num w-5 text-center text-sm font-semibold" aria-live="polite">{value}</span>
      <button type="button" className={btn} aria-label={`Un mulligan más (${label.toLowerCase()})`} disabled={value >= 30} onClick={() => onChange(Math.min(30, value + 1))}>
        <Plus className="size-3.5" />
      </button>
    </div>
  )
}
