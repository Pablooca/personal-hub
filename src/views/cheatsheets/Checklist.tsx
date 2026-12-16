import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { Check as CheckIcon, Copy, RotateCcw } from 'lucide-react'
import { Button, Check, ProgressBar, cx } from '../../components/ui'
import type { Section } from '../../data/cheatsheets'

const KEY = 'ph-checklists'

/** Ticked items by sheet. They live on this device: a checklist is per project and short-lived. */
function readAll(): Record<string, string[]> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, string[]>
  } catch {
    return {}
  }
}

interface ChecklistApi {
  ticked: ReadonlySet<string>
  toggle(id: string): void
  reset(): void
}

const Ctx = createContext<ChecklistApi | null>(null)

const itemId = (section: string, item: string) => `${section}/${item}`
const itemsOf = (s: Section) => s.blocks.flatMap((b) => (b.type === 'check' ? b.items : []))

export function ChecklistProvider({ sheetId, children }: { sheetId: string; children: ReactNode }) {
  const [all, setAll] = useState(readAll)
  const api = useMemo<ChecklistApi>(() => {
    const ticked = new Set(all[sheetId] ?? [])
    const save = (ids: string[]) => {
      const next = { ...all, [sheetId]: ids }
      setAll(next)
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        /* ignore */
      }
    }
    return {
      ticked,
      toggle: (id) => save(ticked.has(id) ? [...ticked].filter((x) => x !== id) : [...ticked, id]),
      reset: () => save([]),
    }
  }, [all, sheetId])
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function CheckItems({ section, items, render }: { section: string; items: string[]; render: (text: string) => ReactNode }) {
  const api = useContext(Ctx)
  return (
    <ul className="space-y-1.5 text-sm leading-relaxed">
      {items.map((item) => {
        const id = itemId(section, item)
        const done = api?.ticked.has(id) ?? false
        return (
          <li key={id} className="flex items-start gap-2.5">
            <div className="pt-0.5">
              <Check checked={done} onChange={() => api?.toggle(id)} label={item} />
            </div>
            <button type="button" className={cx('min-w-0 text-left', done && 'text-faint line-through')} onClick={() => api?.toggle(id)} tabIndex={-1}>
              {render(item)}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** Progress of the whole sheet, with "copy as Markdown" (for an issue or a PR) and "start again". */
export function ChecklistBar({ sections }: { sections: Section[] }) {
  const api = useContext(Ctx)
  const [copied, setCopied] = useState(false)
  const ids = sections.flatMap((s) => itemsOf(s).map((i) => itemId(s.id, i)))
  if (!api || ids.length === 0) return null
  const done = ids.filter((id) => api.ticked.has(id)).length

  async function copy() {
    const text = sections
      .filter((s) => itemsOf(s).length)
      .map((s) => `## ${s.title}\n\n${itemsOf(s).map((i) => `- [${api!.ticked.has(itemId(s.id, i)) ? 'x' : ' '}] ${i}`).join('\n')}`)
      .join('\n\n')
    try {
      await navigator.clipboard.writeText(`${text}\n`)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard not available */
    }
  }

  return (
    <div className="flex items-center gap-3">
      <ProgressBar value={(done / ids.length) * 100} tone="emerald" />
      <span className="num shrink-0 text-xs text-muted">
        {done}/{ids.length}
      </span>
      <Button size="sm" onClick={() => void copy()} title="Para pegarla en un issue, un PR o las notas de un proyecto">
        {copied ? <CheckIcon className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />} {copied ? 'Copiada' : 'Copiar lista'}
      </Button>
      <Button size="sm" variant="ghost" onClick={api.reset} disabled={done === 0}>
        <RotateCcw className="size-3.5" /> Reiniciar
      </Button>
    </div>
  )
}
