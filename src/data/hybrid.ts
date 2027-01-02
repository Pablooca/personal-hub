import type { Dataset, PokemonMatch, TableName, Tables } from '../lib/types'
import { cascadeRemove, completeDataset } from './dataset.ts'
import { classifyError, errorCode, errorMessage, isDuplicate, isNetworkError, noSession, type Failure } from './errors.ts'
import type { Repository } from './repository'

export { isNetworkError }

/**
 * Hybrid persistence: Supabase is the source of truth, localStorage keeps
 *   1. a copy of the data  → the app opens instantly and is readable offline
 *   2. an outbox           → writes the server could not take yet, sent in order later
 *   3. the refused writes  → the ones it will never take, set aside for the user to decide
 * All are keyed by user. Signing out wipes the copy only: 2 and 3 exist nowhere else.
 */
export type Op = (
  | { kind: 'insert'; table: TableName; rows: { id: string }[] }
  | { kind: 'upsert'; table: TableName; rows: { id: string }[] }
  | { kind: 'update'; table: TableName; id: string; patch: Record<string, unknown> }
  | { kind: 'remove'; table: TableName; ids: string[] }
  | { kind: 'updateWhere'; table: TableName; column: string; value: string; patch: Record<string, unknown> }
) & {
  /** Identity in the queue (`id` is the row's). Missing in queues saved by older versions. */
  op_id?: string
}
type QueuedOp = Op & { op_id: string }

export interface RefusedWrite {
  op: QueuedOp
  code: string
  message: string
  /** When the server refused it. */
  date: string
}

export interface PendingState {
  /** Writes waiting to be sent. */
  pending: number
  refused: RefusedWrite[]
  /** This device has no room left: some of the above only live in this tab. */
  unsaved: boolean
  /** The one that has just been refused. */
  justRefused?: RefusedWrite
}

const cacheKey = (userId: string) => `ph-cache-${userId}`
const outboxKey = (userId: string) => `ph-outbox-${userId}`
const refusedKey = (userId: string) => `ph-refused-${userId}`

const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`

/** Same id for the same old entry whoever reads it, so that two tabs agree on what has been sent. */
function withIds(ops: Op[]): QueuedOp[] {
  const seen = new Map<string, number>()
  return ops.map((op) => {
    if (op.op_id) return op as QueuedOp
    const text = JSON.stringify(op)
    const n = seen.get(text) ?? 0
    seen.set(text, n + 1)
    return { ...op, op_id: `old-${n}-${text}` }
  })
}

const touches = (op: Op, id: string) => {
  switch (op.kind) {
    case 'insert':
    case 'upsert':
      return op.rows.some((r) => r.id === id)
    case 'remove':
      return op.ids.includes(id)
    case 'update':
      return op.id === id
    case 'updateWhere':
      return op.value === id // e.g. the id of an event series
  }
}

export function applyOp(d: Dataset, op: Op): Dataset {
  const rows = d[op.table] as unknown as Record<string, unknown>[]
  switch (op.kind) {
    case 'insert':
    case 'upsert': {
      const byId = new Map(rows.map((r) => [r.id, r]))
      for (const r of op.rows) byId.set(r.id, { ...byId.get(r.id), ...r })
      return { ...d, [op.table]: [...byId.values()] }
    }
    case 'update':
      return { ...d, [op.table]: rows.map((r) => (r.id === op.id ? { ...r, ...op.patch } : r)) }
    case 'updateWhere':
      return { ...d, [op.table]: rows.map((r) => (r[op.column] === op.value ? { ...r, ...op.patch } : r)) }
    case 'remove':
      return cascadeRemove(d, op.table, new Set(op.ids))
  }
}

/** The turn by turn of a replay is the bulk of a match: it stays out of the copy in this device. */
const withoutLog = (m: PokemonMatch): PokemonMatch => (m.replays?.length ? { ...m, replays: m.replays.map(({ log: _l, ...g }) => g) } : m)

export function clearLocalCopy(userId: string) {
  try {
    localStorage.removeItem(cacheKey(userId))
  } catch {
    /* ignore */
  }
}

export function createHybridRepository(remote: Repository, userId: string): Repository {
  let memory: Dataset | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let closed = false
  const watchers = new Set<(s: PendingState) => void>()

  const readList = <T>(key: string): T[] => {
    try {
      const raw = JSON.parse(localStorage.getItem(key) ?? '[]') as unknown
      return Array.isArray(raw) ? (raw as T[]) : []
    } catch {
      return []
    }
  }
  /** False if it didn't fit. The copy of the data can be downloaded again and these can't: it makes room for them. */
  const writeList = (key: string, list: unknown[]): boolean => {
    for (const makeRoom of [false, true]) {
      try {
        if (makeRoom) clearLocalCopy(userId)
        if (list.length) localStorage.setItem(key, JSON.stringify(list))
        else localStorage.removeItem(key)
        return true
      } catch {
        /* quota exceeded or storage unavailable */
      }
    }
    return false
  }

  // What could not be written to localStorage stays in this tab…
  let volatile: QueuedOp[] = []
  let volatileRefused: RefusedWrite[] = []
  // …and what could not be deleted from it is remembered as done.
  const gone = new Set<string>()

  const stored = () => withIds(readList<Op>(outboxKey(userId)))
  const outbox = (): QueuedOp[] => {
    const saved = stored()
    const ids = new Set(saved.map((op) => op.op_id))
    return [...saved, ...volatile.filter((op) => !ids.has(op.op_id))].filter((op) => !gone.has(op.op_id))
  }
  const refusedList = (): RefusedWrite[] => {
    const saved = readList<RefusedWrite>(refusedKey(userId))
    const ids = new Set(saved.map((r) => r.op.op_id))
    return [...saved, ...volatileRefused.filter((r) => !ids.has(r.op.op_id))]
  }
  const state = (justRefused?: RefusedWrite): PendingState => ({ pending: outbox().length, refused: refusedList(), unsaved: volatile.length > 0 || volatileRefused.length > 0, justRefused })
  const notify = (justRefused?: RefusedWrite) => {
    const s = state(justRefused)
    watchers.forEach((w) => w(s))
  }

  const enqueue = (op: Op) => {
    const entry = { ...op, op_id: newId() }
    if (writeList(outboxKey(userId), [...outbox(), entry])) volatile = []
    else volatile.push(entry)
    notify()
  }
  /** Always by id and on what is stored now: another tab may have sent or added others meanwhile. */
  const drop = (id: string) => {
    volatile = volatile.filter((op) => op.op_id !== id)
    const saved = stored()
    if (saved.some((op) => op.op_id === id) && !writeList(outboxKey(userId), saved.filter((op) => op.op_id !== id))) gone.add(id)
  }
  const setAside = (op: QueuedOp, e: unknown) => {
    const entry: RefusedWrite = { op, code: errorCode(e), message: errorMessage(e), date: new Date().toISOString() }
    const next = [...refusedList().filter((r) => r.op.op_id !== op.op_id), entry]
    if (writeList(refusedKey(userId), next)) {
      volatileRefused = []
      drop(op.op_id)
    } else {
      // It stays in the stored queue, so that a reload finds it again; here it no longer blocks the rest.
      volatileRefused = next
      gone.add(op.op_id)
    }
    notify(entry)
  }

  const forget = (ids: string[]) => {
    const left = refusedList().filter((r) => !ids.includes(r.op.op_id))
    volatileRefused = writeList(refusedKey(userId), left) ? [] : left
    notify()
  }

  const persist = () => {
    if (closed || !memory) return
    try {
      localStorage.setItem(cacheKey(userId), JSON.stringify({ ...memory, study_questions: [], pokemon_matches: memory.pokemon_matches.map(withoutLog) }))
    } catch {
      // Quota exceeded: better no copy than a half-written one.
      clearLocalCopy(userId)
    }
  }

  /**
   * Without a session supabase-js sends the public key instead, and row level security then hides every
   * row: a delete "works" without deleting, a read comes back empty. Nothing is sent like that.
   */
  const requireSession = async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new TypeError('Failed to fetch')
    if (remote.hasSession && !(await remote.hasSession())) throw noSession()
  }

  const send = async (op: Op) => {
    switch (op.kind) {
      case 'insert':
        try {
          await remote.insertMany(op.table, op.rows as Tables[TableName][])
        } catch (e) {
          if (isDuplicate(e)) await remote.upsertMany(op.table, op.rows as Tables[TableName][])
          else throw e
        }
        return
      case 'upsert':
        return remote.upsertMany(op.table, op.rows as Tables[TableName][])
      case 'update':
        await remote.update(op.table, op.id, op.patch as Partial<Tables[TableName]>)
        return
      case 'remove':
        return remote.removeMany(op.table, op.ids)
      case 'updateWhere':
        return remote.updateWhere(op.table, op.column as never, op.value, op.patch as never)
    }
  }

  /** Runs a write. «Permission denied» may come from a session that expired on the way: it only counts if it repeats with a valid one. */
  const attempt = async <T>(write: () => Promise<T>): Promise<{ ok: true; value: T } | { ok: false; error: unknown; failure: Exclude<Failure, 'permission'> }> => {
    for (let again = false; ; again = true) {
      try {
        await requireSession()
        return { ok: true, value: await write() }
      } catch (error) {
        const failure = classifyError(error)
        if (failure !== 'permission') return { ok: false, error, failure }
        if (again) return { ok: false, error, failure: 'refused' }
      }
    }
  }

  /** One tab at a time: two sending the same queue could apply an old change after a newer one. */
  const alone = async (job: () => Promise<void>) => {
    const locks = typeof navigator === 'undefined' ? undefined : navigator.locks
    if (!locks) return job()
    await locks.request(`ph-flush-${userId}`, { ifAvailable: true }, async (lock) => {
      if (lock) await job()
    })
  }

  let flushing: Promise<void> | null = null
  const flush = (): Promise<void> => {
    flushing ??= alone(async () => {
      for (;;) {
        const [op] = outbox()
        if (!op) break
        const res = await attempt(() => send(op))
        if (res.ok) {
          drop(op.op_id)
          notify()
        } else if (res.failure === 'refused') setAside(op, res.error)
        else break // the rest wait behind it, in order
      }
    }).finally(() => {
      flushing = null
    })
    return flushing
  }

  /** Try now; queue when the server can't take it yet. `fallback` is the optimistic answer. */
  const run = async <T>(op: Op, now: () => Promise<T>, fallback: () => T): Promise<T> => {
    if (outbox().length) await flush()
    if (outbox().length === 0) {
      const res = await attempt(now)
      if (res.ok) return res.value
      if (res.failure === 'refused') throw res.error
    }
    enqueue(op)
    return fallback()
  }

  return {
    ...remote,

    cached() {
      try {
        const raw = localStorage.getItem(cacheKey(userId))
        if (!raw) return null
        return outbox().reduce(applyOp, completeDataset(JSON.parse(raw) as Partial<Dataset>))
      } catch {
        return null
      }
    },

    remember(data) {
      memory = data
      clearTimeout(timer)
      timer = setTimeout(persist, 600)
    },

    flush,

    isQueued: (id) => outbox().some((op) => touches(op, id)),

    async retryRefused(ids) {
      const back = refusedList().filter((r) => ids.includes(r.op.op_id))
      if (!back.length) return
      for (const r of back) gone.delete(r.op.op_id)
      // They are older than anything waiting now.
      const ops = back.map((r) => r.op)
      const rest = outbox().filter((op) => !ids.includes(op.op_id))
      if (writeList(outboxKey(userId), [...ops, ...rest])) volatile = []
      else volatile = [...ops, ...volatile.filter((op) => !ids.includes(op.op_id))]
      forget(ids)
      await flush()
    },

    discardRefused(ids) {
      // One that didn't fit in the refused list is still in the stored queue.
      ids.forEach(drop)
      forget(ids)
    },

    setPrimaryAccount: async (id) => {
      await requireSession()
      return remote.setPrimaryAccount(id)
    },

    watchPending(cb) {
      closed = false
      watchers.add(cb)
      cb(state())
      const save = () => document.visibilityState === 'hidden' && persist()
      const otherTab = (e: StorageEvent) => (e.key === null || e.key === outboxKey(userId) || e.key === refusedKey(userId)) && cb(state())
      document.addEventListener('visibilitychange', save)
      window.addEventListener('storage', otherTab)
      return () => {
        watchers.delete(cb)
        document.removeEventListener('visibilitychange', save)
        window.removeEventListener('storage', otherTab)
        clearTimeout(timer)
        closed = true
      }
    },

    async loadAll() {
      if (outbox().length) await flush()
      try {
        await requireSession()
        const res = await remote.loadAll()
        // What the server has not taken yet stays in view on top of what it has.
        return { ...res, data: outbox().reduce(applyOp, res.data) }
      } catch (e) {
        const copy = memory ?? this.cached!()
        if (copy && classifyError(e) === 'transient') return { data: copy, missing: [], offline: true }
        throw e
      }
    },

    insert: (table, row) => run({ kind: 'insert', table, rows: [row] }, () => remote.insert(table, row), () => row),
    insertMany: (table, rows) => run({ kind: 'insert', table, rows }, () => remote.insertMany(table, rows), () => rows),
    upsertMany: (table, rows) => run({ kind: 'upsert', table, rows }, () => remote.upsertMany(table, rows), () => undefined),
    update: (table, id, patch) =>
      run(
        { kind: 'update', table, id, patch: patch as Record<string, unknown> },
        () => remote.update(table, id, patch),
        () => ({ ...(memory?.[table] as { id: string }[] | undefined)?.find((r) => r.id === id), ...patch }) as Tables[typeof table],
      ),
    remove: (table, id) => run({ kind: 'remove', table, ids: [id] }, () => remote.remove(table, id), () => undefined),
    removeMany: (table, ids) => run({ kind: 'remove', table, ids }, () => remote.removeMany(table, ids), () => undefined),
    updateWhere: (table, column, value, patch) =>
      run(
        { kind: 'updateWhere', table, column, value, patch: patch as Record<string, unknown> },
        () => remote.updateWhere(table, column, value, patch),
        () => undefined,
      ),
  }
}
