/**
 * Telegram event reminders
 * -----------------------------------------------------------------------------
 * Called every minute by pg_cron from inside the database ({ kind: 'tick' }),
 * or manually: { kind: 'test' } and { kind: 'message', text }. It only sends: it must
 * never register a webhook, because the bot reads its messages with the same token.
 * New Apple Pay expenses are announced by the apple-pay-webhook function itself.
 *
 * For each timed event: one message per reminder slot before it starts
 * (default 10 and 5 minutes, EVENT_REMINDERS="10,5") and one when it ends.
 * For each study assessment not yet done/graded, one message per slot:
 *   deliveries: 1 day, 3 h, 1 h, 30 min, 5 min   (DELIVERY_REMINDERS)
 *   exams:      1 month, 2 weeks, 1 week, 2 days, 1 day, 3 h, 1 h   (EXAM_REMINDERS)
 * Summaries and alerts (morning, workout, week, charges, budgets): _shared/daily.ts.
 * notification_log / study_notification_log / message_log guarantee each message is sent once.
 *
 * Auth: `Authorization: Bearer <NOTIFY_SECRET>` (the database reads the same
 * value from Supabase Vault). Deployed with --no-verify-jwt.
 * Failed sends are retried within the tick and on the next ones: deliver.ts, notices.ts.
 * Env: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, NOTIFY_SECRET, OWNER_USER_ID (only that user's
 * data is read; without it 'tick' answers 500), optional EVENT_REMINDERS, TIMEZONE and the times
 * in _shared/daily.ts. SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are injected.
 */
import { createClient } from 'npm:@supabase/supabase-js@2'
import { localNow, parseAt } from '../_shared/brief.ts'
import { runDaily } from '../_shared/daily.ts'
import { isPriceTime } from '../_shared/prices.ts'
import { DELIVERY_SLOTS, EXAM_SLOTS, escapeHtml, parseSlots, sendTelegram } from '../_shared/telegram.ts'
import { createDeliverer } from './deliver.ts'
import { buildNotices, isPaused, loadDue, parseOwner, pause, sendNotices, type Slots } from './notices.ts'

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

async function safeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder()
  const [ha, hb] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))])
  const va = new Uint8Array(ha), vb = new Uint8Array(hb)
  let diff = 0
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i]
  return diff === 0
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { ok: false })

  const secret = Deno.env.get('NOTIFY_SECRET')
  const token = Deno.env.get('TELEGRAM_BOT_TOKEN')
  const chatId = Deno.env.get('TELEGRAM_CHAT_ID')
  const url = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const timeZone = Deno.env.get('TIMEZONE') || 'Europe/Madrid'
  const slots: Slots = {
    event: parseSlots(Deno.env.get('EVENT_REMINDERS')),
    delivery: parseSlots(Deno.env.get('DELIVERY_REMINDERS'), DELIVERY_SLOTS),
    exam: parseSlots(Deno.env.get('EXAM_REMINDERS'), EXAM_SLOTS),
  }

  if (!secret || secret.length < 24 || !url || !serviceKey) {
    console.error('telegram-notify: missing NOTIFY_SECRET or Supabase env')
    return json(500, { ok: false })
  }
  const auth = req.headers.get('authorization') ?? ''
  if (!auth.startsWith('Bearer ') || !(await safeEqual(auth.slice(7).trim(), secret))) return json(401, { ok: false })
  if (!token || !chatId) return json(200, { ok: true, skipped: 'telegram not configured' })

  let body: { kind?: string; text?: string }
  try {
    body = await req.json()
  } catch {
    return json(400, { ok: false })
  }

  if (body.kind === 'test') {
    const ok = await sendTelegram(token, chatId, '🔔 <b>Personal Hub</b>\nLas notificaciones están funcionando.')
    return json(ok ? 200 : 502, { ok })
  }
  if (body.kind === 'message') {
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 3500) : ''
    if (!text) return json(400, { ok: false })
    const ok = await sendTelegram(token, chatId, escapeHtml(text))
    return json(ok ? 200 : 502, { ok })
  }
  if (body.kind !== 'tick') return json(400, { ok: false, message: 'unknown kind' })

  // The service role sees every user's rows: without a valid owner nothing is read.
  const owner = parseOwner(Deno.env.get('OWNER_USER_ID'))
  if (!owner) {
    console.error('telegram-notify: OWNER_USER_ID is missing or is not a UUID; no reminders are sent until it is set')
    return json(500, { ok: false, message: 'OWNER_USER_ID not configured' })
  }

  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  try {
    const now = Date.now()
    const out = createDeliverer({ token, chatId })
    if (await isPaused(db, now)) out.stop()

    const notices = out.ready() ? buildNotices(await loadDue(db, owner, now, slots), owner, now, slots, timeZone) : []
    const failed = await sendNotices(db, notices, out)
    // A text Telegram will never accept counts as done: otherwise it would be built and refused again and again.
    if (out.ready()) await runDaily(db, owner, timeZone, (k) => Deno.env.get(k), async (text) => ['sent', 'rejected'].includes(await out.deliver(text)), now)
    if (out.isBlocked()) await pause(db, now)

    // Daily Cardmarket prices, in their own function: the guide is a 16 MB file.
    if (isPriceTime(parseAt(Deno.env.get('PRICES_AT'), '09:00'), localNow(now, timeZone).minutes))
      try {
        const r = await fetch(`${url}/functions/v1/card-prices`, { method: 'POST', headers: { Authorization: `Bearer ${secret}` }, signal: AbortSignal.timeout(90_000) })
        console.log('card-prices:', r.status, (await r.text()).slice(0, 200))
      } catch (e) {
        console.error('card-prices: not reachable', e)
      }
    return json(200, { ok: true, sent: out.sent(), failed })
  } catch (err) {
    console.error('telegram-notify: error', err)
    return json(500, { ok: false })
  }
})
