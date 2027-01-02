import { useCallback, useEffect, useMemo, useState } from 'react'
import type { MetaFile } from '../../lib/pokemon/meta'
import { bo3TieRate, type TieRate } from '../../lib/pokemon/tieRate'

let cached: MetaFile | null = null
let loading: Promise<MetaFile> | null = null

/** The Limitless Labs metagame file, loaded on first use (it is ~60 KB gzipped). */
export function loadMeta(): Promise<MetaFile> {
  if (cached) return Promise.resolve(cached)
  loading ??= import('../../data/pokemon/birmingham-meta.json').then(
    (m) => (cached = m.default as unknown as MetaFile),
    (e: unknown) => {
      loading = null // the next one tries again
      throw e
    },
  )
  return loading
}

export function useMeta(): MetaFile | null {
  const [meta, setMeta] = useState<MetaFile | null>(cached)
  useEffect(() => {
    if (!meta) void loadMeta().then(setMeta, () => {})
  }, [meta])
  return meta
}

export interface Ties {
  /** Ties per match; null = not known yet (or not at all): nothing that depends on it can be shown. */
  rate: number | null
  state: 'none' | 'loading' | 'ready' | 'short' | 'error'
  /** Where the rate comes from, when the event can have ties. */
  source: TieRate | null
  retry: () => void
}

/** Real tie rate of a TCG BO3; BO1 and VGC have no ties and load nothing. */
export function useTies(bo3: boolean): Ties {
  const [meta, setMeta] = useState<MetaFile | null>(cached)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!bo3 || meta || failed) return
    let live = true
    loadMeta().then(
      (m) => live && setMeta(m),
      () => live && setFailed(true),
    )
    return () => {
      live = false
    }
  }, [bo3, meta, failed])
  const source = useMemo(() => (bo3 && meta ? bo3TieRate(meta) : null), [bo3, meta])
  const retry = useCallback(() => setFailed(false), [])
  if (!bo3) return { rate: 0, state: 'none', source: null, retry }
  if (source) return { rate: source.rate, state: 'ready', source, retry }
  return { rate: null, state: meta ? 'short' : failed ? 'error' : 'loading', source: null, retry }
}
