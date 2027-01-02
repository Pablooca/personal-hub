import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { LOTE2_TABLES, TABLES, cascadeRemove, completeDataset, emptyDataset } from '../data/dataset.ts'
import { explainRefusal } from '../data/errors.ts'
import type { RefusedWrite } from '../data/hybrid'
import { restoreRemoved, revertPatch, revertRows } from '../data/merge.ts'
import type { Repository } from '../data/repository'
import { TABLE_LABELS, planImport, type ImportMode, type ParsedBackup } from '../lib/backup'
import { uid } from '../lib/format'
import type { Dataset, NewRow, TableName, Tables } from '../lib/types'
import { useToast } from './toast'

interface DataApi {
  data: Dataset
  loading: boolean
  error: string | null
  /** Tables the database doesn't have yet (schema.sql needs re-running). */
  missingTables: TableName[]
  /** The server has answered that the Lote 2 migration has run. Until then nothing of it may be written. */
  lote2Ready: boolean
  source: Repository['kind']
  create<K extends TableName>(table: K, row: NewRow<K>): Promise<Tables[K] | null>
  createMany<K extends TableName>(table: K, rows: NewRow<K>[]): Promise<Tables[K][] | null>
  /** False if it couldn't be saved (the user has already been told). */
  update<K extends TableName>(table: K, id: string, patch: Partial<Tables[K]>): Promise<boolean>
  /** Deletes and offers to undo it for a few seconds (pass `silent` to skip the message). */
  remove(table: TableName, id: string, opts?: { silent?: boolean }): Promise<boolean>
  removeMany(table: TableName, ids: string[], opts?: { silent?: boolean }): Promise<boolean>
  updateWhere<K extends TableName>(table: K, column: keyof Tables[K] & string, value: string, patch: Partial<Tables[K]>): Promise<boolean>
  setPrimaryAccount(id: string): Promise<void>
  /** Upload a PDF to private storage and register it; returns the id of its row. */
  uploadStudyFile(subjectId: string, file: File, topic: string): Promise<string | null>
  openStudyFile(path: string): Promise<string | null>
  /** Upload a PDF to private storage only (no row); returns its path, or '' when there is no server. */
  uploadPdf(folder: string, id: string, file: File): Promise<string>
  /** Remove storage objects only. */
  removePdfs(paths: string[]): Promise<void>
  /** Delete the given study files (storage objects + rows). */
  deleteStudyFiles(files: { id: string; storage_path: string }[]): Promise<void>
  reload(): Promise<void>
  /** Merge a JSON backup. Never deletes anything. */
  importBackup(backup: ParsedBackup['data'], mode: ImportMode): Promise<boolean>
  /** Showing the local copy because the server can't be reached. */
  offline: boolean
  /** Writes waiting for a connection. */
  pending: number
  /** What to tell after saving a row: `confirmed` only if the server has it, otherwise that it waits on this device. */
  savedMessage(id: string, confirmed: string): string
  /** The same for several rows: `confirmed` only if the server has all of them. */
  savedManyMessage(ids: string[], confirmed: string): string
  /** Writes the server will not take as they are: set aside until the user decides. */
  refused: RefusedWrite[]
  retryRefused(ids: string[]): Promise<void>
  discardRefused(ids: string[]): void
  /** No room left on this device: some waiting writes only live in this tab. */
  unsaved: boolean
}

const Ctx = createContext<DataApi | null>(null)

const errMsg = (e: unknown) => (e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : 'Error inesperado')

/**
 * Single source of truth for every table. Writes are optimistic: the UI
 * updates instantly and rolls back if the repository (Supabase / local) fails.
 */
const WRITES = ['insert', 'insertMany', 'update', 'remove', 'removeMany', 'updateWhere', 'upsertMany', 'setPrimaryAccount'] as const

export function DataProvider({ repo: source, children }: { repo: Repository; children: ReactNode }) {
  // Start from the copy kept in this device (if any) and refresh in the background.
  const [cached] = useState(() => source.cached?.() ?? null)
  const [data, setDataRaw] = useState<Dataset>(() => cached ?? emptyDataset())
  const [loading, setLoading] = useState(!cached)
  const [offline, setOffline] = useState(false)
  const [{ pending, refused, unsaved }, setQueue] = useState<{ pending: number; refused: RefusedWrite[]; unsaved: boolean }>({ pending: 0, refused: [], unsaved: false })
  const ready = useRef(Boolean(cached))
  // Local edits are counted, so a slow background refresh never overwrites them.
  const writes = useRef({ count: 0, inFlight: 0 })
  const repo = useMemo<Repository>(() => {
    const tracked = { ...source } as Record<string, unknown>
    for (const name of WRITES) {
      tracked[name] = async (...args: unknown[]) => {
        writes.current.count++
        writes.current.inFlight++
        try {
          return await (source[name] as (...a: unknown[]) => Promise<unknown>)(...args)
        } finally {
          writes.current.inFlight--
          writes.current.count++
        }
      }
    }
    return tracked as unknown as Repository
  }, [source])
  const [error, setError] = useState<string | null>(null)
  const [missingTables, setMissingTables] = useState<TableName[]>([])
  const [lote2Ready, setLote2Ready] = useState(source.kind === 'local')
  // Every state update goes through completeDataset so no table can ever be undefined.
  const setData = useCallback((next: Dataset | ((d: Dataset) => Dataset)) => {
    setDataRaw((d) => completeDataset(typeof next === 'function' ? next(completeDataset(d)) : next))
  }, [])
  const toast = useToast()
  // Read side is normalised too (covers state kept across hot reloads by an older version).
  const safeData = useMemo(() => completeDataset(data), [data])
  /** Number of edits of each row, to tell the answer of the last one from older ones. */
  const lastEdit = useRef(new Map<string, number>())
  const dataRef = useRef(safeData)
  dataRef.current = safeData

  const reload = useCallback(async () => {
    if (!ready.current) setLoading(true)
    const started = writes.current.count
    try {
      let res = await repo.loadAll()
      let seen = started
      // Something was edited while loading: what we fetched is already old, ask again.
      for (let i = 0; i < 8 && (writes.current.count !== seen || writes.current.inFlight > 0); i++) {
        await new Promise((r) => setTimeout(r, 300))
        seen = writes.current.count
        res = await repo.loadAll()
      }
      ready.current = true
      setData(res.data)
      setMissingTables(res.missing)
      // Without connection there is no answer: keep the last one.
      if (!res.offline) setLote2Ready(!LOTE2_TABLES.some((t) => res.missing.includes(t)))
      setOffline(Boolean(res.offline))
      setError(null)
    } catch (e) {
      if (ready.current) toast('error', `No se han podido actualizar los datos: ${errMsg(e)}`)
      else setError(errMsg(e))
    } finally {
      setLoading(false)
    }
  }, [repo, setData, toast])

  useEffect(() => {
    void reload()
  }, [reload])

  // Keep the local copy fresh and send anything written while offline.
  useEffect(() => {
    if (ready.current && !loading) repo.remember?.(safeData)
  }, [repo, safeData, loading])

  useEffect(() => {
    if (!repo.watchPending) return
    const stop = repo.watchPending((s) => {
      setQueue(s)
      if (s.justRefused) toast('error', `El servidor ha rechazado un cambio pendiente. ${explainRefusal(s.justRefused.code, s.justRefused.message)} No se ha perdido: está en «Datos».`)
    })
    const onOnline = () => void reload() // flushes the queue first
    const onOffline = () => setOffline(true)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      stop()
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [repo, reload, toast])

  // A failed connection doesn't always fire "online" again: retry while something waits.
  useEffect(() => {
    if (!pending && !offline) return
    const t = setInterval(() => navigator.onLine && void reload(), 30_000)
    return () => clearInterval(t)
  }, [pending, offline, reload])

  // Nowhere to keep them but this tab: say so, and don't let it close quietly.
  useEffect(() => {
    if (!unsaved) return
    toast('error', 'No queda espacio en este dispositivo: hay cambios que solo están en esta pestaña. No la cierres hasta que se envíen.')
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved, toast])

  // Realtime merge (other tabs / devices).
  useEffect(() => {
    if (!repo.subscribe) return
    return repo.subscribe((e) => {
      setData((d) => {
        const rows = (d[e.table] ?? []) as { id: string }[]
        if (e.kind === 'delete') return cascadeRemove(d, e.table, new Set([e.id]))
        const exists = rows.some((r) => r.id === e.row.id)
        return {
          ...d,
          [e.table]: exists ? rows.map((r) => (r.id === e.row.id ? e.row : r)) : [...rows, e.row],
        }
      })
    })
  }, [repo])

  const create = useCallback<DataApi['create']>(
    async (table, row) => {
      const ts = new Date().toISOString()
      const full = { created_at: ts, ...(table === 'projects' ? { updated_at: ts } : {}), ...row, id: row.id ?? uid() } as unknown as Tables[typeof table]
      setData((d) => ({ ...d, [table]: [...d[table], full] }))
      try {
        const saved = await repo.insert(table, full)
        // Edited while it was being saved: what is on screen is newer.
        if (!lastEdit.current.has(`${table}/${full.id}`)) setData((d) => ({ ...d, [table]: (d[table] as { id: string }[]).map((r) => (r.id === full.id ? saved : r)) }))
        return saved
      } catch (e) {
        setData((d) => ({ ...d, [table]: (d[table] as { id: string }[]).filter((r) => r.id !== full.id) }))
        toast('error', `No se ha podido guardar: ${errMsg(e)}`)
        return null
      }
    },
    [repo, toast],
  )

  const createMany = useCallback<DataApi['createMany']>(
    async (table, rows) => {
      if (rows.length === 0) return []
      const now = Date.now()
      const ts = new Date(now).toISOString()
      // One millisecond apart: lists are read back by creation date, so the order given is kept.
      const full = rows.map((row, i) => ({ created_at: new Date(now + i).toISOString(), ...(table === 'projects' ? { updated_at: ts } : {}), ...row, id: row.id ?? uid() })) as unknown as Tables[typeof table][]
      const ids = new Set(full.map((r) => r.id))
      setData((d) => ({ ...d, [table]: [...d[table], ...full] }))
      try {
        const saved = await repo.insertMany(table, full)
        const byId = new Map(saved.filter((r) => !lastEdit.current.has(`${table}/${r.id}`)).map((r) => [r.id, r]))
        setData((d) => ({ ...d, [table]: (d[table] as { id: string }[]).map((r) => byId.get(r.id) ?? r) }))
        return saved
      } catch (e) {
        setData((d) => ({ ...d, [table]: (d[table] as { id: string }[]).filter((r) => !ids.has(r.id)) }))
        toast('error', `No se ha podido guardar: ${errMsg(e)}`)
        return null
      }
    },
    [repo, toast],
  )

  const update = useCallback<DataApi['update']>(
    async (table, id, patch) => {
      const prev = (dataRef.current[table] as { id: string }[]).find((r) => r.id === id)
      if (!prev) return false
      const applied = { ...patch, ...(table === 'projects' ? { updated_at: new Date().toISOString() } : {}) }
      const edit = (f: (row: { id: string }) => object) =>
        setData((d) => ({ ...d, [table]: (d[table] as { id: string }[]).map((r) => (r.id === id ? f(r) : r)) }))
      const key = `${table}/${id}`
      const turn = (lastEdit.current.get(key) ?? 0) + 1
      lastEdit.current.set(key, turn)
      edit((r) => ({ ...r, ...applied }))
      try {
        const saved = await repo.update(table, id, patch)
        // Queued, or edited again meanwhile: what is on screen is newer than the answer.
        if (!repo.isQueued?.(id) && lastEdit.current.get(key) === turn) edit(() => saved)
        return true
      } catch (e) {
        edit((r) => revertPatch(r, prev, applied))
        toast('error', `No se ha podido actualizar: ${errMsg(e)}`)
        return false
      }
    },
    [repo, toast],
  )

  /** Offer to put back what `removed` took away (the rows, their children and the links that were cleared). */
  const offerUndo = useCallback(
    (table: TableName, snapshot: Dataset, ids: Set<string>) => {
      // The PDFs are already gone from storage: nothing to bring back.
      const files = cascadeRemove(snapshot, table, ids).study_files.length !== snapshot.study_files.length
      const n = ids.size
      const message = `${TABLE_LABELS[table]}: ${n === 1 ? 'eliminado' : `${n} eliminados`}`
      if (files) return toast('success', message)
      toast('success', message, {
        label: 'Deshacer',
        onClick: () => {
          void (async () => {
            const { touched } = restoreRemoved(dataRef.current, snapshot, table, ids)
            setData((d) => restoreRemoved(d, snapshot, table, ids).data)
            try {
              for (const [t, rows] of touched) await repo.upsertMany(t, rows as never)
            } catch (e) {
              toast('error', `No se ha podido deshacer: ${errMsg(e)}`)
              await reload()
            }
          })()
        },
      })
    },
    [repo, toast, setData, reload],
  )

  const removeIds = useCallback(
    async (table: TableName, list: string[], send: () => Promise<void>, silent?: boolean) => {
      const snapshot = dataRef.current
      const ids = new Set(list)
      setData((d) => cascadeRemove(d, table, ids))
      try {
        await send()
        if (!silent) offerUndo(table, snapshot, ids)
        return true
      } catch (e) {
        setData((d) => restoreRemoved(d, snapshot, table, ids).data)
        toast('error', `No se ha podido eliminar: ${errMsg(e)}`)
        return false
      }
    },
    [toast, setData, offerUndo],
  )
  const remove = useCallback<DataApi['remove']>((table, id, opts) => removeIds(table, [id], () => repo.remove(table, id), opts?.silent), [repo, removeIds])
  const removeMany = useCallback<DataApi['removeMany']>(
    async (table, ids, opts) => !ids.length || removeIds(table, ids, () => repo.removeMany(table, ids), opts?.silent),
    [repo, removeIds],
  )

  const updateWhere = useCallback<DataApi['updateWhere']>(
    async (table, column, value, patch) => {
      const snapshot = dataRef.current
      const matches = (r: Record<string, unknown>) => r[column] === value
      const ids = new Set((snapshot[table] as unknown as (Record<string, unknown> & { id: string })[]).filter(matches).map((r) => r.id))
      setData((d) => ({ ...d, [table]: (d[table] as unknown as Record<string, unknown>[]).map((r) => (matches(r) ? { ...r, ...patch } : r)) }))
      try {
        await repo.updateWhere(table, column, value, patch)
        return true
      } catch (e) {
        setData((d) => revertRows(d, snapshot, table, ids, patch))
        toast('error', `No se ha podido actualizar: ${errMsg(e)}`)
        return false
      }
    },
    [repo, toast, setData],
  )

  const setPrimaryAccount = useCallback<DataApi['setPrimaryAccount']>(
    async (id) => {
      const before = new Map(dataRef.current.accounts.map((a) => [a.id, a.is_primary]))
      setData((d) => ({ ...d, accounts: d.accounts.map((a) => ({ ...a, is_primary: a.id === id })) }))
      try {
        await repo.setPrimaryAccount(id)
      } catch (e) {
        setData((d) => ({ ...d, accounts: d.accounts.map((a) => ({ ...a, is_primary: before.get(a.id) ?? a.is_primary })) }))
        toast('error', `No se ha podido cambiar la cuenta principal: ${errMsg(e)}`)
      }
    },
    [repo, toast],
  )

  const importBackup = useCallback<DataApi['importBackup']>(
    async (backup, mode) => {
      try {
        const plan = planImport(dataRef.current, backup, mode)
        for (const table of TABLES) {
          const rows = plan.rows[table]
          if (rows?.length) await repo.upsertMany(table, rows as unknown as Tables[typeof table][])
        }
        await reload()
        return true
      } catch (e) {
        toast('error', `No se ha podido importar: ${errMsg(e)}`)
        await reload()
        return false
      }
    },
    [repo, reload, toast],
  )

  const uploadStudyFile = useCallback<DataApi['uploadStudyFile']>(
    async (subjectId, file, topic) => {
      const id = uid()
      let storage_path = ''
      try {
        storage_path = await repo.uploadStudyFile(subjectId, id, file)
        const row = await repo.insert('study_files', {
          id,
          subject_id: subjectId,
          name: file.name.replace(/\.pdf$/i, '').slice(0, 200) || 'Apuntes',
          topic: topic.trim(),
          storage_path,
          size_bytes: file.size,
          created_at: new Date().toISOString(),
        })
        setData((d) => ({ ...d, study_files: [row, ...d.study_files.filter((f) => f.id !== row.id)] }))
        return id
      } catch (e) {
        // A PDF without its row could never be found or deleted.
        if (storage_path) await repo.removeStudyFiles([storage_path]).catch(() => {})
        toast('error', `No se ha podido subir «${file.name}»: ${errMsg(e)}`)
        return null
      }
    },
    [repo, toast, setData],
  )

  const openStudyFile = useCallback<DataApi['openStudyFile']>(
    async (path) => {
      try {
        return await repo.studyFileUrl(path)
      } catch (e) {
        toast('error', errMsg(e))
        return null
      }
    },
    [repo, toast],
  )

  const deleteStudyFiles = useCallback<DataApi['deleteStudyFiles']>(
    async (files) => {
      if (!files.length) return
      try {
        await repo.removeStudyFiles(files.map((f) => f.storage_path))
      } catch (e) {
        toast('error', `No se han podido borrar los PDF: ${errMsg(e)}`)
        return
      }
      await removeMany('study_files', files.map((f) => f.id), { silent: true })
    },
    [repo, toast, removeMany],
  )

  const uploadPdf = useCallback<DataApi['uploadPdf']>(
    async (folder, id, file) => {
      if (repo.kind === 'local') return ''
      try {
        return await repo.uploadStudyFile(folder, id, file)
      } catch (e) {
        toast('error', `El PDF se ha guardado solo en este dispositivo: ${errMsg(e)}`)
        return ''
      }
    },
    [repo, toast],
  )
  const removePdfs = useCallback<DataApi['removePdfs']>(
    async (paths) => {
      if (!paths.length || repo.kind === 'local') return
      try {
        await repo.removeStudyFiles(paths)
      } catch (e) {
        toast('error', `No se han podido borrar los PDF del servidor: ${errMsg(e)}`)
      }
    },
    [repo, toast],
  )

  const savedMessage = useCallback<DataApi['savedMessage']>(
    (id, confirmed) => (repo.isQueued?.(id) ? 'Pendiente de enviar: está en este dispositivo y se guardará al recuperar la conexión' : confirmed),
    [repo],
  )

  const savedManyMessage = useCallback<DataApi['savedManyMessage']>(
    (ids, confirmed) => {
      const waiting = repo.isQueued ? ids.find((id) => repo.isQueued!(id)) : undefined
      return waiting === undefined ? confirmed : savedMessage(waiting, confirmed)
    },
    [repo, savedMessage],
  )
  const retryRefused = useCallback<DataApi['retryRefused']>(
    async (ids) => {
      await repo.retryRefused?.(ids)
      await reload()
    },
    [repo, reload],
  )
  const discardRefused = useCallback<DataApi['discardRefused']>((ids) => repo.discardRefused?.(ids), [repo])

  const value = useMemo<DataApi>(
    () => ({ data: safeData, loading, error, missingTables, lote2Ready, source: repo.kind, create, createMany, update, remove, removeMany, updateWhere, setPrimaryAccount, uploadStudyFile, openStudyFile, deleteStudyFiles, uploadPdf, removePdfs, reload, importBackup, offline, pending, savedMessage, savedManyMessage, refused, retryRefused, discardRefused, unsaved }),
    [safeData, loading, error, missingTables, lote2Ready, repo.kind, create, createMany, update, remove, removeMany, updateWhere, setPrimaryAccount, uploadStudyFile, openStudyFile, deleteStudyFiles, uploadPdf, removePdfs, reload, importBackup, offline, pending, savedMessage, savedManyMessage, refused, retryRefused, discardRefused, unsaved],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useData(): DataApi {
  const v = useContext(Ctx)
  if (!v) throw new Error('useData must be used inside <DataProvider>')
  return v
}
