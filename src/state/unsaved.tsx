import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { DiscardDialog } from '../components/ui'
import { useLayer } from './router'

interface UnsavedApi {
  /** Goes on with `run`, asking first if a page has changes that would be lost. */
  leave(run: () => void): void
  /** A page with unsaved changes; returns how to take it back. */
  hold(): () => void
}
const Ctx = createContext<UnsavedApi | null>(null)

/** Pages (not dialogs, which ask for themselves) whose unsaved changes stop the navigation. */
export function UnsavedProvider({ children }: { children: ReactNode }) {
  const holds = useRef(0)
  const leaving = useRef(false)
  const [next, setNext] = useState<(() => void) | null>(null)

  const go = useCallback((run: () => void) => {
    leaving.current = true // what it calls may ask to leave as well
    try {
      run()
    } finally {
      leaving.current = false
    }
  }, [])
  const leave = useCallback((run: () => void) => (holds.current === 0 || leaving.current ? run() : setNext(() => run)), [])
  const hold = useCallback(() => {
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    holds.current++
    window.addEventListener('beforeunload', warn)
    return () => {
      holds.current--
      window.removeEventListener('beforeunload', warn)
    }
  }, [])
  const value = useMemo(() => ({ leave, hold }), [leave, hold])

  return (
    <Ctx.Provider value={value}>
      {children}
      {next && (
        <DiscardDialog
          onKeep={() => setNext(null)}
          onDiscard={() => {
            setNext(null)
            go(next)
          }}
        />
      )}
    </Ctx.Provider>
  )
}

function useUnsaved(): UnsavedApi {
  const v = useContext(Ctx)
  if (!v) throw new Error('useUnsaved must be used inside <UnsavedProvider>')
  return v
}
export const useLeave = () => useUnsaved().leave

/** While `dirty`, leaving the page (or closing the tab) asks first. Returns `leave`, for the page's own way out. */
export function useUnsavedChanges(dirty: boolean) {
  const { leave, hold } = useUnsaved()
  // Back would take the page away: ask first.
  useLayer(dirty, { back: leave })
  useEffect(() => (dirty ? hold() : undefined), [dirty, hold])
  return leave
}
