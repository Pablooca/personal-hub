/** Owner filter, retries and claims of telegram-notify. Telegram and Supabase are fakes: nothing leaves the process. */
import { registerHooks } from 'node:module'
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { BUDGET_MS, createDeliverer } from '../telegram-notify/deliver.ts'
import { buildNotices, isPaused, loadDue, parseOwner, pause, pauseKey, sendNotices } from '../telegram-notify/notices.ts'

const ME = '11111111-2222-4333-8444-555555555555'
const OTHER = '99999999-2222-4333-8444-555555555555'
const TZ = 'Europe/Madrid'
const NOW = Date.parse('2027-01-11T12:00:00Z')
const SLOTS = { event: [10, 5], delivery: [1440, 180, 60, 30, 5], exam: [43200, 20160, 10080, 2880, 1440, 180, 60] }
const at = (minutes: number) => new Date(NOW + minutes * 60_000).toISOString()

type Row = Record<string, any>
/** Applies the filters for real and keeps which tables were read without the owner. */
function fakeDb(tables: Record<string, Row[]> = {}) {
  const reads: { table: string; owner: unknown }[] = []
  const fail = { delete: 0, upsert: new Set<string>() }
  const from = (table: string) => {
    const filters: [string, (r: Row) => boolean][] = []
    let op = 'select'
    let row: Row = {}
    let conflict: string[] = []
    let owner: unknown
    const add = (k: string, f: (r: Row) => boolean) => (filters.push([k, f]), q)
    const run = () => {
      const rows = (tables[table] ??= [])
      if (op === 'upsert') {
        if (fail.upsert.has(row.event_id)) return { data: null, error: new Error('db down') }
        if (rows.some((r) => conflict.every((k) => r[k] === row[k]))) return { data: [], error: null }
        rows.push(row)
        return { data: [row], error: null }
      }
      const hit = rows.filter((r) => filters.every(([, f]) => f(r)))
      if (op === 'delete') {
        if (fail.delete-- > 0) return { data: null, error: new Error('db down') }
        tables[table] = rows.filter((r) => !hit.includes(r))
      } else reads.push({ table, owner })
      return { data: hit, error: null, count: hit.length }
    }
    const q: any = {
      select: () => q, order: () => q, limit: () => q, in: () => q,
      eq: (k: string, v: unknown) => (k === 'user_id' && (owner = v), add(k, (r) => r[k] === v)),
      is: (k: string, v: unknown) => add(k, (r) => (r[k] ?? null) === v),
      gt: (k: string, v: any) => add(k, (r) => r[k] > v), gte: (k: string, v: any) => add(k, (r) => r[k] >= v),
      lt: (k: string, v: any) => add(k, (r) => r[k] < v), lte: (k: string, v: any) => add(k, (r) => r[k] <= v),
      upsert: (v: Row, o: { onConflict: string }) => ((op = 'upsert'), (row = v), (conflict = o.onConflict.split(',')), q),
      delete: () => ((op = 'delete'), q),
      then: (done: any, no: any) => Promise.resolve().then(run).then(done, no),
    }
    return q
  }
  return { client: { from } as any, tables, reads, fail }
}

const event = (id: string, user_id: string, start: number, end: number) => ({ id, user_id, title: id, category: 'work', all_day: false, start_at: at(start), end_at: at(end) })
const exam = (id: string, user_id: string, due: number, kind = 'exam') => ({ id, user_id, name: id, kind, due_at: at(due), weight: '40', grade: null, is_done: false, subject: { name: `asignatura-${id}`, user_id } })

type Reply = number | 'network' | { status: number; body: unknown }
/** Telegram that gives these replies in order (the last one repeats), with a clock that only moves when told. */
function telegram(replies: Reply[], msPerCall = 50) {
  const clock = { ms: NOW }
  const calls: string[] = []
  const waits: number[] = []
  const out = createDeliverer({
    token: 'T', chatId: '1',
    now: () => clock.ms,
    sleep: async (ms) => void (waits.push(ms), (clock.ms += ms)),
    fetch: (async (_url: string, init: RequestInit) => {
      const r = replies[Math.min(calls.length, replies.length - 1)]
      calls.push(JSON.parse(String(init.body)).text)
      clock.ms += msPerCall
      if (r === 'network') throw new TypeError('fetch failed https://api.telegram.org/botT/')
      return typeof r === 'number' ? Response.json({ ok: r === 200 }, { status: r }) : Response.json(r.body, { status: r.status })
    }) as typeof fetch,
  })
  return { out, calls, waits, clock }
}
const noticesFor = async (db: ReturnType<typeof fakeDb>, now = NOW) => buildNotices(await loadDue(db.client, ME, now, SLOTS), ME, now, SLOTS, TZ)

beforeEach((t) => (t as any).mock.method(console, 'error', () => {}))

test('only a UUID is a valid owner', () => {
  assert.equal(parseOwner(` ${ME.toUpperCase()} `), ME)
  for (const bad of [undefined, '', 'yo', `${ME}x`, ME.slice(1), `${ME},${OTHER}`]) assert.equal(parseOwner(bad), null)
})

test('events and exams of another user are never read', async () => {
  const db = fakeDb({
    events: [event('mio', ME, 8, 60), event('ajeno', OTHER, 8, 60), event('mio-fin', ME, -60, -1), event('ajeno-fin', OTHER, -60, -1)],
    study_assessments: [exam('mi-examen', ME, 100), exam('examen-ajeno', OTHER, 100), exam('mi-entrega', ME, 25, 'delivery')],
  })
  const notices = await noticesFor(db)
  assert.deepEqual(notices.map((n) => [n.id, n.kind]), [['mio', 'start10'], ['mio-fin', 'end'], ['mi-examen', 'before180'], ['mi-entrega', 'before30']])
  assert.deepEqual(db.reads.map((r) => r.owner), [ME, ME, ME])
  assert.match(notices[2].text, /asignatura-mi-examen · 40 %/)
})

test('a subject that belongs to someone else is not named', async () => {
  const db = fakeDb({ study_assessments: [{ ...exam('x', ME, 100), subject: { name: 'ajena', user_id: OTHER } }] })
  const [n] = await noticesFor(db)
  assert.match(n.text, /\nEstudios · /)
})

test('passing failures are retried within the call; the notice is sent once', async () => {
  for (const first of ['network', 500, { status: 429, body: { parameters: { retry_after: 2 } } }] as Reply[]) {
    const db = fakeDb({ events: [event('e', ME, 8, 60)] })
    const t = telegram([first, 200])
    assert.equal(await sendNotices(db.client, await noticesFor(db), t.out), 0)
    assert.equal(await sendNotices(db.client, await noticesFor(db), telegram([200]).out), 0)
    assert.equal(t.calls.length, 2)
    assert.equal(t.out.sent(), 1)
    assert.deepEqual(db.tables.notification_log, [{ event_id: 'e', kind: 'start10' }])
    if (typeof first === 'object') assert.deepEqual(t.waits, [2000])
  }
})

test('still failing: the claim is freed and the next tick sends it', async () => {
  const db = fakeDb({ events: [event('e', ME, 8, 60)], study_assessments: [exam('x', ME, 100)] })
  const down = telegram([503])
  await sendNotices(db.client, await noticesFor(db), down.out)
  assert.equal(down.calls.length, 4) // 3 attempts for the first, 1 for the next
  assert.deepEqual([db.tables.notification_log, db.tables.study_notification_log], [[], []])
  const up = telegram([200])
  await sendNotices(db.client, await noticesFor(db, NOW + 60_000), up.out)
  assert.equal(up.out.sent(), 2)
})

test('a free claim survives one failed delete', async () => {
  const db = fakeDb({ events: [event('e', ME, 8, 60)] })
  db.fail.delete = 1
  assert.equal(await sendNotices(db.client, await noticesFor(db), telegram([503]).out), 0)
  assert.deepEqual(db.tables.notification_log, [])
})

test('a long retry_after is not waited for and nothing else is sent in this tick', async () => {
  const db = fakeDb({ events: [event('a', ME, 8, 60), event('b', ME, 8, 60)] })
  const t = telegram([{ status: 429, body: { parameters: { retry_after: 40 } } }])
  await sendNotices(db.client, await noticesFor(db), t.out)
  assert.equal(t.calls.length, 1)
  assert.deepEqual(t.waits, [])
  assert.deepEqual(db.tables.notification_log, [])
})

test('the whole tick stays within its budget, well below the 15 s of pg_net', async () => {
  const db = fakeDb({ events: Array.from({ length: 30 }, (_, i) => event(`e${i}`, ME, 8, 60)) })
  const t = telegram(['network'], 4_000)
  await sendNotices(db.client, await noticesFor(db), t.out)
  assert.ok(t.clock.ms - NOW <= BUDGET_MS + 4_000, `${t.clock.ms - NOW} ms`)
  assert.ok(BUDGET_MS <= 10_000)
  assert.deepEqual(db.tables.notification_log, [])
})

test('a text Telegram never accepts keeps its claim (no endless retries) and does not block the others', async () => {
  const db = fakeDb({ study_assessments: [exam('malo', ME, 100), exam('bueno', ME, 100)] })
  const t = telegram([{ status: 400, body: { description: "Bad Request: can't parse entities" } }, 200])
  await sendNotices(db.client, await noticesFor(db), t.out)
  assert.equal(t.out.sent(), 1)
  assert.equal(db.tables.study_notification_log.length, 2)
  const again = telegram([200])
  await sendNotices(db.client, await noticesFor(db, NOW + 60_000), again.out)
  assert.equal(again.calls.length, 0)
})

test('a database error in one notice does not stop the rest', async () => {
  const db = fakeDb({ events: [event('roto', ME, 8, 60), event('bien', ME, 8, 60)] })
  db.fail.upsert.add('roto')
  const t = telegram([200])
  assert.equal(await sendNotices(db.client, await noticesFor(db), t.out), 1)
  assert.equal(t.out.sent(), 1)
})

test('blocked bot or wrong token: one call, claims freed, paused until the next quarter of an hour', async () => {
  for (const reply of [401, 403, { status: 400, body: { description: 'Bad Request: chat not found' } }] as Reply[]) {
    const db = fakeDb({ study_assessments: [exam('a', ME, 40000), exam('b', ME, 40000)] })
    const t = telegram([reply])
    await sendNotices(db.client, await noticesFor(db), t.out)
    assert.equal(t.calls.length, 1)
    assert.ok(t.out.isBlocked())
    assert.deepEqual(db.tables.study_notification_log, [])
    await pause(db.client, NOW)
    assert.equal(await isPaused(db.client, NOW + 14 * 60_000), true)
    assert.equal(await isPaused(db.client, NOW + 15 * 60_000), false)
  }
  assert.ok(pauseKey(NOW).length <= 200)
})

test('the token never reaches the log', async (t) => {
  const log = t.mock.method(console, 'error', () => {})
  await telegram(['network']).out.deliver('x')
  assert.doesNotMatch(JSON.stringify(log.mock.calls.map((c) => c.arguments)), /botT|api\.telegram/)
})

// ------------------------------------------------------------ the real index.ts
test('the function itself: tick needs a valid owner; test and message do not', async (t) => {
  const g = globalThis as any
  const db = fakeDb({ events: [event('mio', ME, 0, 0), event('ajeno', OTHER, 0, 0)] })
  let clients = 0
  let handler: (r: Request) => Promise<Response> = async () => assert.fail('no handler')
  const env: Record<string, string> = { NOTIFY_SECRET: 's'.repeat(32), TELEGRAM_BOT_TOKEN: 'T', TELEGRAM_CHAT_ID: '1', SUPABASE_URL: 'https://db.invalid', SUPABASE_SERVICE_ROLE_KEY: 'k', PRICES_AT: 'off', BUDGET_ALERTS: 'off', MORNING_AT: 'off', WORKOUT_AT: 'off', WEEKLY_AT: 'off', BILLS_AT: 'off' }
  g.Deno = { env: { get: (k: string) => env[k] }, serve: (h: typeof handler) => (handler = h) }
  g.fakeCreateClient = () => (clients++, db.client)
  const hooks = registerHooks({
    resolve: (spec, ctx, next) => (spec.startsWith('npm:') ? { url: 'data:text/javascript,export const createClient = () => globalThis.fakeCreateClient()', shortCircuit: true } : next(spec, ctx)),
  })
  t.after(() => {
    hooks.deregister()
    delete g.Deno
    delete g.fakeCreateClient
  })
  const texts: string[] = []
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.match(String(url), /^https:\/\/api\.telegram\.org\//)
    texts.push(JSON.parse(String(init.body)).text)
    return Response.json({ ok: true })
  })
  await import('../telegram-notify/index.ts')
  const call = (body: unknown) => handler(new Request('https://x.invalid', { method: 'POST', headers: { Authorization: `Bearer ${env.NOTIFY_SECRET}` }, body: JSON.stringify(body) }))

  // Deployed with --no-verify-jwt: this check is the only thing between the function and the internet.
  const as = (authorization: string | undefined, method = 'POST') =>
    handler(new Request('https://x.invalid', { method, headers: authorization === undefined ? {} : { Authorization: authorization }, ...(method === 'POST' ? { body: '{"kind":"test"}' } : {}) }))
  for (const auth of [undefined, '', 'Bearer', 'Bearer ', 'Bearer mal', `Bearer ${env.NOTIFY_SECRET}x`, env.NOTIFY_SECRET, `Basic ${env.NOTIFY_SECRET}`]) assert.equal((await as(auth)).status, 401, String(auth))
  assert.equal((await as(`Bearer ${env.NOTIFY_SECRET}`, 'GET')).status, 405)
  const good = env.NOTIFY_SECRET
  for (const weak of ['', 'corto']) {
    env.NOTIFY_SECRET = weak // not set, or easy to guess: closed for everyone
    assert.equal((await as(`Bearer ${weak}`)).status, 500)
  }
  env.NOTIFY_SECRET = good
  assert.deepEqual([clients, db.reads.length, texts.length], [0, 0, 0])

  for (const bad of [undefined, 'yo']) {
    if (bad) env.OWNER_USER_ID = bad
    assert.equal((await call({ kind: 'tick' })).status, 500)
    assert.equal((await call({ kind: 'test' })).status, 200)
    assert.equal((await call({ kind: 'message', text: 'hola' })).status, 200)
  }
  assert.equal(clients, 0)
  assert.equal(db.reads.length, 0)

  env.OWNER_USER_ID = ME
  const real = Date.now()
  for (const e of db.tables.events) Object.assign(e, { start_at: new Date(real + 8 * 60_000).toISOString(), end_at: new Date(real + 60 * 60_000).toISOString() })
  texts.length = 0
  const res = await call({ kind: 'tick' })
  assert.deepEqual([res.status, await res.json()], [200, { ok: true, sent: 1, failed: 0 }])
  assert.equal(texts.length, 1)
  assert.match(texts[0], /mio/)
  assert.ok(db.reads.filter((r) => r.table !== 'message_log').every((r) => r.owner === ME))
})
