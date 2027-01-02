/** What the forms and the bot write of a game. Pure. */
import type { GameCause, MatchFormat, MatchSession, NewRow, PokemonMatch, RoundGame } from '../types'
import { causeFor, fitReasons } from './quickLog.ts'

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

/** A TCG game as any form (or the bot) has it. What a form doesn't ask for is left out and not written. */
export interface TcgMatchForm {
  date: string
  format: MatchFormat
  result: RoundGame['result']
  games: RoundGame[]
  first: boolean | null
  deckId: string | null
  opponent: string
  /** undefined = not touched: what was saved stays. */
  rival?: Pick<PokemonMatch, 'opponent_archetype' | 'opponent_icons' | 'opponent_deck_name'>
  reasons: readonly string[]
  lesson: string
  mulls: number
  oppMulls: number
  session?: MatchSession
  /** Only in the long form. */
  dice?: boolean | null
  venue?: string
  notes?: string
}

/**
 * The only place that turns a TCG game into columns of `pokemon_matches`: quick log, long form and bot.
 * As a patch over `previous`; `newTcgMatch` adds the rest for a new row.
 */
export function tcgMatchFields(f: TcgMatchForm, previous: (LogFields & { cause?: GameCause }) | null) {
  const log = logFields(f, previous)
  return {
    date: f.date,
    format: f.format,
    result: f.result,
    games: f.games,
    went_first: f.games[0]?.first ?? f.first,
    deck_id: f.deckId || null,
    opponent_name: f.opponent.trim().slice(0, 120),
    ...(f.rival ? { ...f.rival, opponent_deck_name: f.rival.opponent_deck_name.trim().slice(0, 120) } : {}),
    cause: f.result === 'loss' ? causeFor(fitReasons(f.result, f.reasons), previous?.cause ?? '') : ('' as const),
    ...log,
    ...(f.session !== undefined ? { session: f.session } : {}),
    ...(f.dice !== undefined ? { won_dice: f.dice } : {}),
    ...(f.venue !== undefined ? { venue: f.venue.trim() } : {}),
    ...(f.notes !== undefined ? { notes: f.notes } : {}),
  }
}

/** A new row, complete: every column that the table requires has a value. */
export const newTcgMatch = (f: TcgMatchForm): NewRow<'pokemon_matches'> => ({
  game: 'tcg',
  won_dice: null,
  team_id: null,
  venue: '',
  opponent_archetype: '',
  opponent_icons: [],
  opponent_deck_name: '',
  opponent_pokemon: [],
  my_pokemon: [],
  teams: null,
  replays: [],
  notes: '',
  ...tcgMatchFields(f, null),
})
