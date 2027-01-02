import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Saving from a form: one save at a time (a second tap or Enter does nothing until it ends) and `open()`
 * to know whether the form is still on screen once the save answers.
 */
export function useSubmit() {
  const lock = useRef(false)
  const mounted = useRef(true)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const run = useCallback(async (save: () => Promise<unknown>) => {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try {
      await save()
    } finally {
      lock.current = false
      setBusy(false)
    }
  }, [])
  const open = useCallback(() => mounted.current, [])
  return { busy, run, open }
}

/** Has any of these values changed since the form opened? */
export function useChanged(...values: unknown[]): boolean {
  const now = JSON.stringify(values)
  const [first] = useState(now)
  return now !== first
}

/** One message for several rows: `confirmed` only if the server has them all. */
export const savedAll = (savedMessage: (id: string, confirmed: string) => string, ids: readonly string[], confirmed: string) => ids.map((id) => savedMessage(id, confirmed)).find((m) => m !== confirmed) ?? confirmed
