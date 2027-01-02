/**
 * Sends one tick's messages to Telegram, retrying what can be fixed by waiting.
 * All the messages of a tick share one time budget: pg_net hangs up after 15 s.
 * No Deno or npm APIs, so it is tested in Node.
 */

/**
 * sent     → delivered.
 * retry    → a passing failure (network, 429, 5xx, no time left): try again on the next tick.
 * blocked  → Telegram refuses everything (token, chat or blocked bot): it needs a person.
 * rejected → Telegram will never accept this text.
 */
export type Outcome = 'sent' | 'retry' | 'blocked' | 'rejected'

export const BUDGET_MS = 9_000
const ATTEMPTS = 3
const ATTEMPT_MS = 4_000
const BACKOFF_MS = [500, 1_500]
const MAX_RETRY_AFTER_S = 3
/** With less than this left, a request would probably be cut half way: leave it for the next tick. */
const MIN_LEFT_MS = 1_000

export interface DelivererDeps {
  token: string
  chatId: string
  fetch?: typeof fetch
  now?: () => number
  sleep?: (ms: number) => Promise<void>
}

export function createDeliverer({ token, chatId, fetch: request = fetch, now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }: DelivererDeps) {
  const deadline = now() + BUDGET_MS
  const left = () => deadline - now()
  let sent = 0
  /** Once one message has used up its attempts, the rest get a single one, so they all have their chance. */
  let attempts = ATTEMPTS
  /** Set when trying anything else in this tick is pointless. */
  let stopped: 'retry' | 'blocked' | null = null

  async function post(text: string): Promise<{ status: number; description: string; retryAfter: number }> {
    try {
      const res = await request(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
        signal: AbortSignal.timeout(Math.min(ATTEMPT_MS, left())),
      })
      if (res.ok) return { status: 200, description: '', retryAfter: 0 }
      const body = (await res.json().catch(() => null)) as { description?: string; parameters?: { retry_after?: number } } | null
      return { status: res.status, description: String(body?.description ?? '').slice(0, 200), retryAfter: Number(body?.parameters?.retry_after) || 0 }
    } catch (err) {
      // The error text may carry the URL, and with it the token: only its name is logged.
      return { status: 0, description: err instanceof Error ? err.name : 'network error', retryAfter: 0 }
    }
  }

  async function deliver(text: string): Promise<Outcome> {
    for (let i = 0; i < attempts; i++) {
      if (stopped) return stopped
      if (left() < MIN_LEFT_MS) return 'retry'
      const r = await post(text)
      if (r.status === 200) {
        sent++
        return 'sent'
      }
      console.error('telegram-notify: not delivered', r.status, r.description)
      if ([401, 403, 404].includes(r.status) || (r.status === 400 && /chat not found|chat_id is empty|deactivated|upgraded to a supergroup/i.test(r.description))) return (stopped = 'blocked')
      if (r.status === 429) {
        if (r.retryAfter > MAX_RETRY_AFTER_S || r.retryAfter * 1000 + MIN_LEFT_MS > left()) return (stopped = 'retry')
        await sleep(Math.max(1, r.retryAfter) * 1000)
      } else if (r.status >= 400 && r.status < 500) return 'rejected'
      else if (i + 1 < attempts) await sleep(Math.min(BACKOFF_MS[i], Math.max(0, left())))
    }
    attempts = 1
    return 'retry'
  }

  return {
    deliver,
    /** False when there is no point in claiming another message now. */
    ready: () => !stopped && left() >= MIN_LEFT_MS,
    /** Send nothing else in this tick. */
    stop: () => void (stopped = 'blocked'),
    isBlocked: () => stopped === 'blocked',
    sent: () => sent,
  }
}
export type Deliverer = ReturnType<typeof createDeliverer>
