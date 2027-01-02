import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Target } from '../lib/agenda'
import type { ViewId } from '../components/Shell'
import { useData } from './data'
import { router, useRoute, type To } from './router'
import { useLeave } from './unsaved'

/** Opening anything from anywhere: dialogs open on top, pages are navigated to. */
interface NavApi {
  open(t: Target): void
  go(v: ViewId): void
  /** To a page of a section. Asks first if this one has changes that would be lost. */
  to(to: To): void
  /** What is open in a dialog on top of the page (it is in the address too). */
  dialog: Target | null
  closeDialog(): void
  /** Lesson waiting for its view to pick it up. */
  focus: Target | null
  clearFocus(): void
}

const Ctx = createContext<NavApi | null>(null)

export function NavProvider({ onNavigate, children }: { onNavigate: (v: ViewId) => void; children: ReactNode }) {
  const { data } = useData()
  const { ver: dialog } = useRoute()
  const [focus, setFocus] = useState<Target | null>(null)

  const leave = useLeave()
  const to = useCallback((next: To) => leave(() => router().navigate(next)), [leave])
  const open = useCallback(
    (t: Target) => {
      const pokemon = (game: string | undefined, tab: string, ver: Target | null = t): To => ({ view: 'pokemon', parts: [game === 'vgc' ? 'vgc' : 'tcg', tab], ver })
      switch (t.kind) {
        case 'project':
          return to({ view: 'projects', parts: [t.id] })
        case 'subject':
          return to({ view: 'studies', parts: ['subject', t.id] })
        case 'plan':
          return to({ view: 'studies', parts: ['plan', t.id] })
        case 'sheet':
          return to({ view: 'cheatsheets', parts: t.id.split('/') })
        case 'tournament': {
          const page = pokemon(data.tournaments.find((x) => x.id === t.id)?.game, 'tournaments', null)
          return to({ ...page, parts: [...page.parts!, t.id] })
        }
        case 'deck':
          return to(pokemon('tcg', 'library'))
        case 'team':
          return to(pokemon('vgc', 'library'))
        case 'card':
          return to(pokemon('tcg', 'collection'))
        case 'match':
          return to(pokemon(data.pokemon_matches.find((x) => x.id === t.id)?.game, 'matches'))
        case 'lesson':
          return leave(() => {
            setFocus(t)
            router().navigate({ view: 'languages' })
          })
        default:
          router().navigate({ ...router().get(), ver: t })
      }
    },
    [leave, to, data.tournaments, data.pokemon_matches],
  )
  const closeDialog = useCallback(() => router().navigate({ ...router().get(), ver: null }), [])
  const clearFocus = useCallback(() => setFocus(null), [])
  const value = useMemo<NavApi>(() => ({ open, go: onNavigate, to, dialog, closeDialog, focus, clearFocus }), [open, onNavigate, to, dialog, closeDialog, focus, clearFocus])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useNav(): NavApi {
  const v = useContext(Ctx)
  if (!v) throw new Error('useNav must be used inside <NavProvider>')
  return v
}

/** Run `onFocus` once when this view is asked to show one of `kinds`. */
export function useFocusTarget(kinds: readonly Target['kind'][], onFocus: (t: Target) => void) {
  const { focus, clearFocus } = useNav()
  useEffect(() => {
    if (!focus || !kinds.includes(focus.kind)) return
    onFocus(focus)
    clearFocus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus])
}

/** Id of what is open in a dialog of this kind, for the view that shows it, and how to open or close it. */
export function useDialogId(kind: Target['kind']): [string | null, (id: string | null) => void] {
  const { ver } = useRoute()
  const set = useCallback((id: string | null) => router().navigate({ ...router().get(), ver: id ? { kind, id } : null }), [kind])
  return [ver?.kind === kind ? ver.id : null, set]
}

/** Tab of a section, from its address or, if it doesn't say, `fallback`. Changing it is not a new page for Back. */
export function useTab<T extends string>(tabs: readonly T[], fallback: T, at = 0): [T, (t: T) => void] {
  const { parts } = useRoute()
  const tab = tabs.find((t) => t === parts[at]) ?? fallback
  const set = useCallback(
    (t: T) => {
      const now = router().get()
      router().navigate({ view: now.view, parts: [...now.parts.slice(0, at), t] }, { replace: now.parts.length <= at + 1 })
    },
    [at],
  )
  return [tab, set]
}
