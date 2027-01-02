/** What the long forms (loose match and round) write of the quick-log fields. Pure. */
import type { RoundGame } from '../types'
import { fitReasons } from './quickLog.ts'

export interface LogFields {
  reasons?: string[]
  lesson?: string
  mulligans?: number
  opp_mulligans?: number
}

/**
 * Quick-log fields of a TCG game. Only the ones that matter are sent, so games still save before schema.sql
 * adds the columns. The note (`lesson`) is kept whatever the result: QuickLog writes it on wins and ties too.
 * `result` null = nothing was played (bye, no-show, agreed draw).
 */
export function logFields(form: { result: RoundGame['result'] | null; reasons: readonly string[]; lesson: string; mulls: number; oppMulls: number }, previous: LogFields | null): LogFields {
  const reasons = form.result ? fitReasons(form.result, form.reasons) : []
  const lesson = form.lesson.trim().slice(0, 200)
  const mulls = form.result ? form.mulls : 0
  const oppMulls = form.result ? form.oppMulls : 0
  return {
    ...(reasons.length || previous?.reasons?.length ? { reasons } : {}),
    ...(lesson || previous?.lesson ? { lesson } : {}),
    ...(mulls || previous?.mulligans ? { mulligans: mulls } : {}),
    ...(oppMulls || previous?.opp_mulligans ? { opp_mulligans: oppMulls } : {}),
  }
}

/** A custom rival needs something to tell it apart: its Pokémon or its name (QuickLog only asks for the name). */
export const customRivalIncomplete = (r: { id: string; icons: readonly string[]; name: string }) => r.id === 'other' && !r.icons.length && !r.name.trim()
