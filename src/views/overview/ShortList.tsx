import { useId, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cx } from '../../components/ui'

/** The first `max` rows of a list, and a button that shows the rest. One more row is never worth a button. */
export function ShortList({ rows, max, className = 'space-y-1.5' }: { rows: ReactNode[]; max: number; className?: string }) {
  const [all, setAll] = useState(false)
  const id = useId()
  const hidden = rows.length > max + 1 ? rows.length - max : 0
  return (
    <>
      <ul id={id} className={className}>
        {hidden && !all ? rows.slice(0, max) : rows}
      </ul>
      {hidden > 0 && (
        <button type="button" aria-expanded={all} aria-controls={id} onClick={() => setAll(!all)} className="mt-1 inline-flex min-h-8 items-center gap-1 text-xs font-medium text-muted hover:text-fg pointer-coarse:min-h-11">
          <ChevronDown className={cx('size-3.5 transition-transform', all && 'rotate-180')} /> {all ? 'Ver menos' : `Ver más (${hidden})`}
        </button>
      )}
    </>
  )
}
