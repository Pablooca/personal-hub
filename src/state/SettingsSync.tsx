import { useCallback, useEffect, useRef } from 'react'
import { RULES_EVENT } from '../lib/holidays'
import { emptySync, isSynced, planSettings, type SyncState } from '../lib/settings'
import { useData } from './data'

/** Fired after bringing preferences from another device, for what is already on screen. */
export const SETTINGS_EVENT = 'ph-settings-adopted'

const readLocal = () => {
  const out = new Map<string, string>()
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)!
    if (isSynced(key)) out.set(key, localStorage.getItem(key)!)
  }
  return out
}
const readState = (key: string): SyncState => {
  try {
    return { ...emptySync(), ...(JSON.parse(localStorage.getItem(key) ?? '{}') as Partial<SyncState>) }
  } catch {
    return emptySync()
  }
}

/**
 * Keeps the preferences of this browser and the `user_settings` table in step. It does nothing until the
 * server has answered that the table exists, so without the migration everything stays as it was.
 */
export function SettingsSync({ userId }: { userId: string }) {
  const { data, lote2Ready, offline, create, update } = useData()
  const on = lote2Ready && !offline
  const rows = useRef(data.user_settings)
  rows.current = data.user_settings
  const busy = useRef(false)
  /** A write that failed is not tried again until the app is opened again: the user has already been told. */
  const failed = useRef(new Set<string>())

  const sync = useCallback(async () => {
    if (!on || busy.current) return
    busy.current = true
    const stateKey = `ph-settings-sync-${userId}`
    try {
      const before = readState(stateKey)
      const plan = planSettings(readLocal(), rows.current, before)
      for (const { key, value } of plan.adopt) {
        if (value === null) localStorage.removeItem(key)
        else localStorage.setItem(key, value)
      }
      const save = () => {
        const text = JSON.stringify(plan.state)
        if (text !== localStorage.getItem(stateKey)) localStorage.setItem(stateKey, text)
      }
      save()
      if (plan.adopt.length) {
        window.dispatchEvent(new Event(SETTINGS_EVENT))
        window.dispatchEvent(new Event(RULES_EVENT))
      }
      for (const { key, value, id } of plan.push) {
        if (failed.current.has(key)) continue
        const ok = id ? await update('user_settings', id, { value }) : await create('user_settings', { key, value })
        if (!ok) {
          failed.current.add(key)
          continue
        }
        plan.state.same[key] = value
        delete plan.state.held[key]
        save()
      }
    } catch {
      /* no localStorage: nothing to share */
    } finally {
      busy.current = false
    }
  }, [on, userId, create, update])

  useEffect(() => void sync(), [sync, data.user_settings])
  // The screens write straight to localStorage: look now and then, and when leaving.
  useEffect(() => {
    if (!on) return
    const look = () => void sync()
    const t = setInterval(look, 4000)
    document.addEventListener('visibilitychange', look)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', look)
    }
  }, [on, sync])
  return null
}
