import { test } from 'node:test'
import assert from 'node:assert/strict'

const store = new Map<string, string>()
Object.assign(globalThis, {
  localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
})
const { applyOp, createHybridRepository, isNetworkError } = await import('./hybrid.ts')
const { emptyDataset } = await import('./dataset.ts')

const offline = () => Promise.reject(new TypeError('Failed to fetch'))
function fakeRemote() {
  const state = { online: true, refuse: false, log: [] as string[] }
  const go = (what: string) => async () => {
    if (!state.online) return offline()
    if (state.refuse) throw { code: '23514', message: 'violates check constraint' }
    state.log.push(what)
  }
  const remote = {
    kind: 'supabase',
    loadAll: async () => (state.online ? { data: emptyDataset(), missing: [] } : offline()),
    insert: async (t: string, row: { id: string }) => (await go(`insert ${t} ${row.id}`)(), row),
    insertMany: async (t: string, rows: { id: string }[]) => (await go(`insert ${t} ${rows.map((r) => r.id)}`)(), rows),
    upsertMany: async (t: string, rows: { id: string }[]) => go(`upsert ${t} ${rows.map((r) => r.id)}`)(),
    update: async (t: string, id: string, p: object) => (await go(`update ${t} ${id}`)(), { id, ...p }),
    remove: async (t: string, id: string) => go(`remove ${t} ${id}`)(),
    removeMany: async (t: string, ids: string[]) => go(`remove ${t} ${ids}`)(),
    updateWhere: async (t: string) => go(`updateWhere ${t}`)(),
  }
  return { state, remote: remote as never }
}
const row = (id: string) => ({ id, name: id }) as never

test('writes made offline are queued and sent in order when the connection returns', async () => {
  store.clear()
  const { state, remote } = fakeRemote()
  const repo = createHybridRepository(remote, 'u')
  state.online = false
  await repo.insert('tournaments', row('a'))
  await repo.update('tournaments', 'a', { name: 'b' } as never)
  await repo.remove('tournaments', 'z')
  assert.equal(JSON.parse(store.get('ph-outbox-u')!).length, 3)
  state.online = true
  await repo.insert('tournaments', row('c')) // a new write flushes the queue first
  assert.deepEqual(state.log, ['insert tournaments a', 'update tournaments a', 'remove tournaments z', 'insert tournaments c'])
  assert.equal(store.has('ph-outbox-u'), false)
})

test('a write the server refuses is reported and does not block the queue', async () => {
  store.clear()
  const { state, remote } = fakeRemote()
  const repo = createHybridRepository(remote, 'u')
  state.online = false
  await repo.insert('tournaments', row('a'))
  state.online = true
  state.refuse = true
  await repo.flush!()
  assert.equal(store.has('ph-outbox-u'), false)
  await assert.rejects(() => repo.insert('tournaments', row('b')), (e: { code?: string }) => e.code === '23514')
})

test('offline load returns the local copy with pending edits applied', async () => {
  store.clear()
  const { state, remote } = fakeRemote()
  store.set('ph-cache-u', JSON.stringify({ tournaments: [{ id: 'a', name: 'old' }] }))
  state.online = false
  const repo = createHybridRepository(remote, 'u')
  await repo.update('tournaments', 'a', { name: 'new' } as never)
  const res = await repo.loadAll()
  assert.equal(res.offline, true)
  assert.equal(res.data.tournaments[0].name, 'new')
})

test('applyOp mirrors the cascades of the database', () => {
  const d = { ...emptyDataset(), tournaments: [{ id: 't', deck_id: 'd' }], tournament_rounds: [{ id: 'r', tournament_id: 't' }], tcg_decks: [{ id: 'd' }] } as never
  assert.equal(applyOp(d, { kind: 'remove', table: 'tournaments', ids: ['t'] }).tournament_rounds.length, 0)
  assert.equal(applyOp(d, { kind: 'remove', table: 'tcg_decks', ids: ['d'] }).tournaments[0].deck_id, null)
})

test('network errors are told apart from server errors', () => {
  assert.ok(isNetworkError(new TypeError('Load failed')))
  assert.ok(!isNetworkError({ code: '42501', message: 'new row violates row-level security policy' }))
})

// ------------------------------------------------------------------ errors that are not about the connection

/** A server that answers what the test says and keeps the rows it accepts. */
function server() {
  const rows = new Map<string, Record<string, unknown>>()
  const s = { rows, sent: [] as string[], session: true, loads: 0, fail: (_op: string, _id: string): unknown => null }
  const go = async (op: string, id: string, done: () => void) => {
    await new Promise((r) => setTimeout(r, 1))
    const e = s.fail(op, id)
    if (e) throw e
    s.sent.push(`${op} ${id}`)
    done()
  }
  const put = (r: { id: string }) => {
    if (rows.has(r.id)) throw { code: '23505', message: 'duplicate key value violates unique constraint "transactions_pkey"', status: 409 }
    rows.set(r.id, { ...r })
  }
  const remote = {
    kind: 'supabase',
    hasSession: async () => s.session,
    loadAll: async () => (s.loads++, { data: { ...emptyDataset(), transactions: [...rows.values()] }, missing: [] }),
    insert: async (_t: string, r: { id: string }) => (await go('insert', r.id, () => put(r)), r),
    insertMany: async (_t: string, l: { id: string }[]) => (await go('insert', l.map((r) => r.id).join(), () => l.forEach(put)), l),
    upsertMany: async (_t: string, l: { id: string }[]) => go('upsert', l.map((r) => r.id).join(), () => l.forEach((r) => rows.set(r.id, { ...r }))),
    update: async (_t: string, id: string, p: object) => {
      await go('update', id, () => {
        if (!rows.has(id)) throw { code: 'PGRST116', message: 'no rows', status: 406 }
        rows.set(id, { ...rows.get(id), ...p })
      })
      return rows.get(id)
    },
    remove: async (_t: string, id: string) => go('remove', id, () => void rows.delete(id)),
    removeMany: async (_t: string, ids: string[]) => go('remove', ids.join(), () => ids.forEach((id) => rows.delete(id))),
  }
  return { s, repo: () => createHybridRepository(remote as never, 'u') }
}
const expense = (id: string, amount = 1) => ({ id, type: 'expense', amount, description: id }) as never
const offlineError = () => new TypeError('Failed to fetch')
const http503 = () => ({ message: 'upstream connect error', code: '', status: 503 })
const queue = () => JSON.parse(store.get('ph-outbox-u') ?? '[]') as { rows?: { id: string }[]; id?: string }[]
const refused = () => JSON.parse(store.get('ph-refused-u') ?? '[]') as { op: { op_id: string; rows?: { id: string }[] }; code: string; date: string }[]
const queueThree = async (s: ReturnType<typeof server>['s'], repo: ReturnType<ReturnType<typeof server>['repo']>) => {
  s.fail = offlineError
  for (const id of ['g1', 'g2', 'g3']) await repo.insert('transactions', expense(id))
}

test('regression: three expenses queued offline survive a 503 and are stored once, in order, when it recovers', async () => {
  store.clear()
  const { s, repo } = server()
  const r = repo()
  await queueThree(s, r)
  s.fail = http503
  await r.flush!()
  assert.equal(queue().length, 3, 'the 503 must not drop any')
  assert.equal(refused().length, 0)
  assert.ok(r.isQueued!('g2'))
  // The first one goes through, then the server falls again.
  s.fail = (_op, id) => (id === 'g1' ? null : http503())
  await r.flush!()
  assert.deepEqual(queue().map((op) => op.rows![0].id), ['g2', 'g3'])
  s.fail = () => null
  await r.flush!()
  assert.deepEqual(s.sent, ['insert g1', 'insert g2', 'insert g3'])
  assert.deepEqual([...s.rows.keys()], ['g1', 'g2', 'g3'])
  assert.equal(store.has('ph-outbox-u'), false)
})

test('regression: an expired session keeps the queue, whatever shape the error has', async () => {
  const shapes = [
    { code: 'PGRST303', message: 'JWT expired', status: 401 },
    { code: 'PGRST301', message: 'JWT expired' },
    { code: '42501', message: 'new row violates row-level security policy for table "transactions"', status: 401 },
  ]
  for (const e of shapes) {
    store.clear()
    const { s, repo } = server()
    const r = repo()
    await queueThree(s, r)
    s.fail = () => e
    await r.flush!()
    assert.equal(queue().length, 3, JSON.stringify(e))
    s.fail = () => null
    await r.flush!()
    assert.equal(s.rows.size, 3)
  }
})

test('without a session nothing is sent: a delete as nobody would seem to work and delete nothing', async () => {
  store.clear()
  const { s, repo } = server()
  s.rows.set('old', { id: 'old' })
  s.session = false
  const r = repo()
  r.remember!({ ...emptyDataset(), transactions: [{ id: 'old' }] } as never)
  await r.remove('transactions', 'old')
  assert.deepEqual(s.sent, [])
  assert.equal(queue().length, 1)
  const res = await r.loadAll()
  assert.equal(s.loads, 0, 'an anonymous read would come back empty')
  assert.equal(res.data.transactions.length, 1)
  s.session = true
  await r.flush!()
  assert.equal(s.rows.size, 0)
})

test('permission denied with a valid session is a real refusal and does not block the queue', async () => {
  store.clear()
  const { s, repo } = server()
  const r = repo()
  await queueThree(s, r)
  s.fail = (_op, id) => (id === 'g1' ? { code: '42501', message: 'row-level security', status: 403 } : null)
  await r.flush!()
  assert.deepEqual([...s.rows.keys()], ['g2', 'g3'])
  assert.equal(refused()[0].code, '42501')
})

test('a definitive refusal is set aside, survives a reload and can be retried or discarded; the rest go on', async () => {
  store.clear()
  const { s, repo } = server()
  const r = repo()
  await queueThree(s, r)
  const missingColumn = { code: 'PGRST204', message: "Could not find the 'x' column in the schema cache", status: 400 }
  s.fail = (_op, id) => (id === 'g2' ? missingColumn : null)
  await r.flush!()
  assert.deepEqual([...s.rows.keys()], ['g1', 'g3'])
  assert.equal(store.has('ph-outbox-u'), false)
  const [entry] = refused()
  assert.equal(entry.op.rows![0].id, 'g2')
  assert.ok(entry.date)
  // Another visit, after running schema.sql.
  const later = repo()
  s.fail = () => null
  await later.retryRefused!([entry.op.op_id])
  assert.ok(s.rows.has('g2'))
  assert.equal(refused().length, 0)

  s.fail = offlineError
  await later.insert('transactions', expense('g4'))
  s.fail = () => missingColumn
  await later.flush!()
  later.discardRefused!([refused()[0].op.op_id])
  assert.equal(store.has('ph-refused-u'), false)
})

test('a write made while the server fails is queued like one made offline', async () => {
  store.clear()
  const { s, repo } = server()
  const r = repo()
  s.fail = http503
  const saved = await r.insert('transactions', expense('v1'))
  assert.equal((saved as { id: string }).id, 'v1')
  assert.ok(r.isQueued!('v1'))
  s.fail = () => null
  // The list shows the server's rows plus what is still waiting; here it has just been sent.
  assert.equal((await r.loadAll()).data.transactions.length, 1)
  assert.ok(!r.isQueued!('v1'))
})

test('an insert whose answer got lost is not duplicated', async () => {
  store.clear()
  const { s, repo } = server()
  const r = repo()
  await queueThree(s, r)
  s.rows.set('g1', { id: 'g1' })
  s.fail = () => null
  await r.flush!()
  assert.deepEqual([...s.rows.keys()], ['g1', 'g2', 'g3'])
  assert.equal(refused().length, 0)
})

test('queues saved by older versions (entries without id) are sent, equal ones included', async () => {
  store.clear()
  const { s, repo } = server()
  s.rows.set('a', { id: 'a' })
  store.set('ph-outbox-u', JSON.stringify([
    { kind: 'insert', table: 'transactions', rows: [{ id: 'o1' }] },
    { kind: 'update', table: 'transactions', id: 'a', patch: { amount: 5 } },
    { kind: 'update', table: 'transactions', id: 'a', patch: { amount: 6 } },
    { kind: 'update', table: 'transactions', id: 'a', patch: { amount: 5 } },
    { kind: 'remove', table: 'transactions', ids: ['x'] },
  ]))
  await repo().flush!()
  assert.deepEqual(s.sent, ['insert o1', 'update a', 'update a', 'update a', 'remove x'])
  assert.equal(s.rows.get('a')!.amount, 5)
  assert.equal(store.has('ph-outbox-u'), false)
})

test('two tabs sending at once never drop a write that has not been sent', async () => {
  store.clear()
  const { s, repo } = server()
  const [one, two] = [repo(), repo()]
  await queueThree(s, one)
  s.fail = () => null
  // The second tab adds another while both are sending.
  const flushes = [one.flush!(), two.flush!()]
  await new Promise((r) => setTimeout(r, 2))
  s.fail = (_op, id) => (id === 'g4' ? http503() : null)
  await two.insert('transactions', expense('g4'))
  await Promise.all(flushes)
  assert.deepEqual([...s.rows.keys()].sort(), ['g1', 'g2', 'g3'])
  assert.deepEqual(queue().map((op) => op.rows![0].id), ['g4'])
  s.fail = () => null
  await one.flush!()
  assert.ok(s.rows.has('g4'))
})

test('no room left: the copy gives way, then the queue stays in memory and says so', async () => {
  store.clear()
  const { s, repo } = server()
  const r = repo()
  const real = localStorage.setItem
  Object.assign(globalThis, { document: { addEventListener() {}, removeEventListener() {} }, window: { addEventListener() {}, removeEventListener() {} } })
  const seen: { pending: number; unsaved: boolean; refused: unknown[] }[] = []
  const stop = r.watchPending!((x) => seen.push(x))
  try {
    store.set('ph-cache-u', 'big')
    localStorage.setItem = (k, v) => {
      if (store.has('ph-cache-u')) throw new Error('QuotaExceededError')
      real(k, v)
    }
    s.fail = offlineError
    await r.insert('transactions', expense('q1'))
    assert.equal(queue().length, 1, 'dropping the copy made room')
    assert.equal(seen.at(-1)!.unsaved, false)

    localStorage.setItem = () => {
      throw new Error('QuotaExceededError')
    }
    await r.insert('transactions', expense('q2'))
    assert.deepEqual([seen.at(-1)!.pending, seen.at(-1)!.unsaved], [2, true])
    // Refused with nowhere to write it down: still listed, still in the stored queue, and the next one goes on.
    s.fail = (_op, id) => (id === 'q1' ? { code: '23514', message: 'check', status: 400 } : null)
    await r.flush!()
    assert.ok(s.rows.has('q2'))
    assert.deepEqual([seen.at(-1)!.pending, seen.at(-1)!.refused.length, seen.at(-1)!.unsaved], [0, 1, true])
    assert.equal(queue().length, 1)
  } finally {
    localStorage.setItem = real
    stop()
  }
})
