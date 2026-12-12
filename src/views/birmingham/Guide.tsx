import { useState, type ReactNode } from 'react'
import { ChevronDown, Info } from 'lucide-react'
import { cx } from '../../components/ui'

const KEY = 'ph-bham-guides-closed'
const readClosed = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]
  } catch {
    return []
  }
}

/** Short, collapsible explanation of what a tab is for. Remembers if you closed it. */
export function Guide({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const [closed, setClosed] = useState(() => readClosed().includes(id))
  const toggle = () => {
    const next = closed ? readClosed().filter((x) => x !== id) : [...new Set([...readClosed(), id])]
    setClosed(!closed)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }
  return (
    <div className="mb-4 rounded-xl border border-accent/30 bg-accent/5">
      <button type="button" onClick={toggle} aria-expanded={!closed} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium">
        <Info className="size-4 shrink-0 text-accent" />
        <span className="min-w-0 flex-1">{title}</span>
        <ChevronDown className={cx('size-4 shrink-0 text-muted transition', !closed && 'rotate-180')} />
      </button>
      {!closed && <div className="space-y-1 px-3 pb-3 pl-9 text-sm text-muted">{children}</div>}
    </div>
  )
}
