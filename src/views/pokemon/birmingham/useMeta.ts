import { useEffect, useState } from 'react'
import type { MetaFile } from '../../../lib/pokemon/meta'

let cached: MetaFile | null = null
let loading: Promise<MetaFile> | null = null

/** The Limitless Labs metagame file, loaded on first use (it is ~60 KB gzipped). */
export function loadMeta(): Promise<MetaFile> {
  if (cached) return Promise.resolve(cached)
  loading ??= import('../../../data/pokemon/birmingham-meta.json').then((m) => (cached = m.default as unknown as MetaFile))
  return loading
}

export function useMeta(): MetaFile | null {
  const [meta, setMeta] = useState<MetaFile | null>(cached)
  useEffect(() => {
    if (!meta) void loadMeta().then(setMeta)
  }, [meta])
  return meta
}
