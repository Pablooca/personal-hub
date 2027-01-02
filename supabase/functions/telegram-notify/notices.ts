/**
 * Event and study reminders of one tick: what is due for the owner, each sent once.
 * No Deno or npm APIs at run time, so it is tested in Node with a fake client.
 */
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { claim } from '../_shared/load.ts'
import { deadlineMessage, eventEndMessage, eventStartMessage, examMessage, reminderSlot, type EventRow } from '../_shared/telegram.ts'
import type { Deliverer } from './deliver.ts'

/** OWNER_USER_ID, or null if it is missing or not a UUID: then nothing may be read. */
export function parseOwner(raw: string | undefined): string | null {
  const id = (raw ?? '').trim().toLowerCase()
  return /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id) ? id : null
}

export interface Slots {
  event: number[]
  delivery: number[]
  exam: number[]
}
/** An ended event is announced for this long; the log prevents repeats. */
const END_WINDOW_MS = 5 * 60_000

type Event = EventRow & { id: string }
type Subject = { name?: string; user_id?: string }
interface Assessment {
  id: string
  name: string
  kind: string
  due_at: string
  weight: number | string
  subject: Subject | Subject[] | null
}

/** The service role skips RLS, so every query here must be limited to the owner. */
export async function loadDue(db: SupabaseClient, owner: string, now: number, slots: Slots) {
  const iso = (ms: number) => new Date(ms).toISOString()
  const cols = 'id, title, start_at, end_at, category'
  const [starting, ending, deadlines] = await Promise.all([
    db.from('events').select(cols).eq('user_id', owner).eq('all_day', false).gt('start_at', iso(now)).lte('start_at', iso(now + Math.max(...slots.event) * 60_000)),
    db.from('events').select(cols).eq('user_id', owner).eq('all_day', false).gt('end_at', iso(now - END_WINDOW_MS)).lte('end_at', iso(now)),
    db
      .from('study_assessments')
      .select('id, name, kind, due_at, weight, subject:study_subjects(name, user_id)')
      .eq('user_id', owner)
      .eq('is_done', false)
      .is('grade', null)
      .gt('due_at', iso(now))
      .lte('due_at', iso(now + Math.max(...slots.delivery, ...slots.exam) * 60_000)),
  ])
  for (const r of [starting, ending, deadlines]) if (r.error) throw r.error
  return { starting: (starting.data ?? []) as Event[], ending: (ending.data ?? []) as Event[], deadlines: (deadlines.data ?? []) as unknown as Assessment[] }
}

interface Notice {
  table: 'notification_log' | 'study_notification_log'
  column: 'event_id' | 'assessment_id'
  id: string
  kind: string
  text: string
}

export function buildNotices({ starting, ending, deadlines }: Awaited<ReturnType<typeof loadDue>>, owner: string, now: number, slots: Slots, timeZone: string): Notice[] {
  const minutesTo = (at: string) => Math.max(1, Math.ceil((new Date(at).getTime() - now) / 60_000))
  const event = { table: 'notification_log', column: 'event_id' } as const
  const study = { table: 'study_notification_log', column: 'assessment_id' } as const
  const out: Notice[] = []
  for (const e of starting) {
    const left = minutesTo(e.start_at)
    const slot = reminderSlot(left, slots.event)
    if (slot !== null) out.push({ ...event, id: e.id, kind: `start${slot}`, text: eventStartMessage(e, left, timeZone) })
  }
  for (const e of ending) out.push({ ...event, id: e.id, kind: 'end', text: eventEndMessage(e, timeZone) })
  for (const a of deadlines) {
    const left = minutesTo(a.due_at)
    const isExam = a.kind === 'exam'
    const slot = reminderSlot(left, isExam ? slots.exam : slots.delivery)
    if (slot === null) continue
    const subject = Array.isArray(a.subject) ? a.subject[0] : a.subject
    const name = (subject?.user_id === owner && subject.name) || 'Estudios'
    out.push({ ...study, id: a.id, kind: `before${slot}`, text: (isExam ? examMessage : deadlineMessage)({ name: a.name, due_at: a.due_at, weight: Number(a.weight) }, name, left, timeZone) })
  }
  return out
}

/**
 * Claim first (insert … on conflict do nothing) and send only if the claim is ours: two ticks never send the
 * same notice. A failed send frees the claim, so the next minute tries again while the notice is still due.
 * If the function dies between claim and send, that notice is lost and the next slot takes over: the
 * alternative, sending before claiming, would repeat it every minute if the log could not be written.
 */
async function sendOnce(db: SupabaseClient, n: Notice, out: Deliverer): Promise<void> {
  const { data, error } = await db.from(n.table).upsert({ [n.column]: n.id, kind: n.kind }, { onConflict: `${n.column},kind`, ignoreDuplicates: true }).select(n.column)
  if (error) throw error
  if (!data?.length) return
  const outcome = await out.deliver(n.text)
  if (outcome === 'sent') return
  // Never acceptable: keep the claim, or an exam notice would be retried every minute for weeks.
  if (outcome === 'rejected') return console.error('telegram-notify: discarded', n.kind, n.id)
  for (let i = 0; i < 2; i++) {
    const { error: failed } = await db.from(n.table).delete().eq(n.column, n.id).eq('kind', n.kind)
    if (!failed) return
    if (i) throw failed
  }
}

/** One failing notice never stops the others. Returns how many could not be handled. */
export async function sendNotices(db: SupabaseClient, notices: Notice[], out: Deliverer): Promise<number> {
  let failed = 0
  for (const n of notices) {
    if (!out.ready()) break // unclaimed: the next tick sends them
    try {
      await sendOnce(db, n, out)
    } catch (err) {
      failed++
      console.error('telegram-notify: notice failed', n.kind, n.id, err)
    }
  }
  return failed
}

/**
 * When Telegram refuses everything (wrong token, blocked bot) only a person can fix it. The claims are freed so
 * nothing is lost, and this key stops further attempts for the rest of the quarter of an hour.
 */
export const pauseKey = (now: number) => `telegram-blocked:${new Date(Math.floor(now / 900_000) * 900_000).toISOString().slice(0, 16)}`

export async function isPaused(db: SupabaseClient, now: number): Promise<boolean> {
  const { data, error } = await db.from('message_log').select('key').eq('key', pauseKey(now))
  if (error) throw error
  return !!data?.length
}
export const pause = async (db: SupabaseClient, now: number) => void (await claim(db, pauseKey(now)))
