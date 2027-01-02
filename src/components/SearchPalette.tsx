import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Plus, Search } from 'lucide-react'
import { arrange, lookUp, rank, search, type SearchHit, type Target } from '../lib/agenda'
import { ADD_ACTIONS, ADD_KINDS, searchActions, type AddKind } from '../lib/capture'
import { RECENTS, readRecents, saveRecent } from '../lib/recents'
import { searchSheets, sheetById, sheetEntries, type SheetEntry } from '../lib/sheetSearch'
import { useData } from '../state/data'
import { useNav } from '../state/nav'
import { NAV } from './Shell'
import { Modal, cx } from './ui'

type Row = { key: string; group: string; title: string; detail: string; score: number; add?: boolean; run: () => void }

/** The cheat sheets weigh more than the rest of the app: they come with the first search, and only once. */
let sheets: SheetEntry[] | null = null
function useSheets() {
  const [state, setState] = useState<SheetEntry[] | 'loading' | 'failed'>(sheets ?? 'loading')
  useEffect(() => {
    if (sheets) return
    let live = true
    import('../data/cheatsheets').then(
      (m) => {
        sheets ??= sheetEntries(m.CHEATSHEETS, m.parseSheet)
        if (live) setState(sheets)
      },
      () => live && setState('failed'),
    )
    return () => {
      live = false
    }
  }, [])
  return state
}

/** ⌘K: jump to a section, open anything by name or add something new. */
export function SearchPalette({ onAdd, onClose }: { onAdd: (kind: AddKind) => void; onClose: () => void }) {
  const { data } = useData()
  const { open, go } = useNav()
  const [query, setQuery] = useState('')
  const deferred = useDeferredValue(query)
  const [active, setActive] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  // After the dialog has taken the focus, which it doesn't give to a combobox by itself.
  useEffect(() => {
    const t = setTimeout(() => input.current?.focus())
    return () => clearTimeout(t)
  }, [])
  const found = useSheets()
  const [recents] = useState(readRecents)

  const rows = useMemo<Row[]>(() => {
    const q = deferred.trim()
    const index = typeof found === 'string' ? [] : found
    const section = (n: (typeof NAV)[number], score: number): Row => ({ key: `nav-${n.id}`, group: 'Ir a', title: n.label, detail: '', score, run: () => go(n.id) })
    const action = (kind: AddKind, score: number): Row => ({ key: `add-${kind}`, group: 'Acciones', title: ADD_ACTIONS[kind].title, detail: ADD_ACTIONS[kind].detail, score, add: true, run: () => onAdd(kind) })
    const hit = (h: SearchHit, group = h.group): Row => ({ key: `${group}-${h.key}-${h.title}`, group, title: h.title, detail: h.detail, score: h.score, run: () => openHit(h.target) })
    function openHit(t: Target) {
      saveRecent(t)
      open(t)
      // Already on that page: its address doesn't change, so it wouldn't move by itself.
      if (t.kind === 'sheet') setTimeout(() => document.getElementById(`cs-${t.id.split('/')[1]}`)?.scrollIntoView())
    }
    if (!q) {
      const named = new Map(lookUp(data, recents).map((h) => [h.key, h]))
      const last = recents.flatMap((t) => (t.kind === 'sheet' ? sheetById(index, t.id) : named.get(`${t.kind}-${t.id}`)) ?? []).slice(0, RECENTS)
      return [...ADD_KINDS.map((k) => action(k, 0)), ...last.map((h) => hit(h, 'Recientes')), ...NAV.map((n) => section(n, 0))]
    }
    return arrange([
      ...NAV.flatMap((n) => {
        const score = rank(q, n.label)
        return score === null ? [] : [section(n, score)]
      }),
      ...searchActions(q).map((a) => action(a.kind, a.score)),
      ...search(data, q).map((h) => hit(h)),
      ...searchSheets(index, q).map((h) => hit(h)),
    ])
  }, [data, deferred, found, recents, go, open, onAdd])

  useEffect(() => setActive(0), [deferred])
  useEffect(() => {
    list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  function choose(r: Row | undefined) {
    if (!r) return
    onClose()
    r.run()
  }

  return (
    <Modal open wide dirty={false} onClose={onClose} title="Buscar">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
        <input
          ref={input}
          className="field h-11 pl-9"
          role="combobox"
          aria-expanded
          aria-controls="search-results"
          aria-activedescendant={rows[active] && `search-${active}`}
          aria-label="Buscar en todo"
          placeholder="Busca, o escribe «nuevo gasto»…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((a) => Math.min(a + 1, rows.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((a) => Math.max(a - 1, 0))
            } else if (e.key === 'Enter') {
              e.preventDefault()
              choose(rows[active])
            }
          }}
        />
      </div>
      <div id="search-results" ref={list} role="listbox" aria-label="Resultados" className="mt-3 min-h-64">
        {rows.map((r, i) => (
          <div key={r.key}>
            {(i === 0 || rows[i - 1].group !== r.group) && <div role="presentation" className="eyebrow px-2 pt-3 pb-1">{r.group}</div>}
            <button
              type="button"
              role="option"
              aria-selected={i === active}
              id={`search-${i}`}
              data-i={i}
              onMouseMove={() => setActive(i)}
              onClick={() => choose(r)}
              className={cx('flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left', i === active && 'bg-surface-2')}
            >
              {r.add && <Plus className="size-4 shrink-0 text-accent" />}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{r.title}</span>
                {r.detail && <span className="block truncate text-xs text-muted">{r.detail}</span>}
              </span>
              <ArrowRight className={cx('size-4 shrink-0 text-faint', i !== active && 'opacity-0')} />
            </button>
          </div>
        ))}
        {!rows.length && <p className="px-2 py-8 text-center text-sm text-muted">{found === 'loading' ? 'Buscando en las cheat sheets…' : `Nada coincide con «${query}».`}</p>}
        {found === 'failed' && deferred.trim() && <p className="px-2 pt-3 text-xs text-muted">No se han podido cargar las cheat sheets: no salen en la búsqueda.</p>}
      </div>
    </Modal>
  )
}
