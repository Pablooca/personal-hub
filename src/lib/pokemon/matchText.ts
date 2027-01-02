/**
 * A game dictated in one line: «partida 1-2 dragapult mano muerta». Pure, and shared with the Telegram bot.
 * Two steps, because the list of decks is only loaded when there is a game to save:
 * `parseMatch` reads the score and `readRival` finds the deck, the reasons and the note.
 */
import type { MatchFormat } from '../types'
import type { Score } from './quickLog'

export interface SpokenMatch {
  score: Score
  format: MatchFormat
  /** Who went first, if said. */
  first: boolean | null
  /** «ayer»; null = today. */
  yesterday: boolean
  /** What is left: rival, reasons and note. */
  text: string
}

export interface SpokenRival<D> {
  /** One = found; several = it could be any of these, best guess first; none = not recognised. */
  decks: D[]
  reasons: string[]
  /** The words that are neither deck nor reason, as they were written. */
  lesson: string
}

/** Lower case, no accents, same length as the original, so that positions match. */
const fold = (s: string) => [...s].map((c) => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() || c).join('')
const tidy = (s: string) => s.replace(/\s+/g, ' ').replace(/^[\s,.;:·-]+|[\s,;:·-]+$/g, '')

const WORD_SCORE: Record<string, Score> = { w: 'W', v: 'W', victoria: 'W', ganada: 'W', gano: 'W', l: 'L', d: 'L', derrota: 'L', perdida: 'L', pierdo: 'L', t: 'T', e: 'T', empate: 'T', empatada: 'T' }
const GAMES_SCORE: Record<string, [Score, MatchFormat]> = { '1-0': ['W', 'bo1'], '0-1': ['L', 'bo1'], '2-0': ['2-0', 'bo3'], '2-1': ['2-1', 'bo3'], '1-2': ['1-2', 'bo3'], '0-2': ['0-2', 'bo3'], '1-1': ['1-1', 'bo3'] }

/** What follows «partida». null = no score in front, so it can't be saved. */
export function parseMatch(raw: string): SpokenMatch | null {
  const text = tidy(raw.normalize('NFC'))
  const m = fold(text).match(/^(?:(\d)\s*[-–a/]\s*(\d)|([a-z]+))(?=\s|,|$)/)
  if (!m) return null
  const known = m[3] ? (Object.hasOwn(WORD_SCORE, m[3]) ? ([WORD_SCORE[m[3]], 'bo1'] as const) : undefined) : GAMES_SCORE[`${m[1]}-${m[2]}`]
  if (!known) return null
  let rest = text.slice(m[0].length)
  const take = (re: RegExp) => {
    const hit = fold(rest).match(re)
    if (hit) rest = `${rest.slice(0, hit.index)} ${rest.slice(hit.index! + hit[0].length)}`
    return hit !== null
  }
  const yesterday = take(/(?<=^|\s)ayer(?=\s|,|$)/)
  const first = take(/(?<=^|\s)(?:voy|iba|empece|empezando|yendo|saliendo|sali)\s+(?:de\s+)?primer[oa]?(?=\s|,|$)/) ? true : take(/(?<=^|\s)(?:voy|iba|empece|empezando|yendo|saliendo|sali)\s+(?:de\s+)?segund[oa](?=\s|,|$)/) ? false : null
  return { score: known[0], format: known[1], first, yesterday, text: tidy(rest.replace(/^\s*(?:contra|vs\.?)\s+/i, '')) }
}

/** Ways of saying each reason. The keys are the ones of `LOSS_REASONS` and «opp_concede». */
const SAID: [reason: string, re: RegExp][] = [
  ['opp_concede', /(?:el\s+)?rival\s+concede/],
  ['concede', /concedo(?:\s+yo)?/],
  ['unknown', /no\s+conocia(?:\s+(?:el\s+)?(?:matchup|mazo|emparejamiento))?/],
  ['matchup', /mal\s+(?:matchup|emparejamiento)/],
  ['brick', /mano\s+muerta|mala\s+mano|brick(?:ead[oa])?/],
  ['rng', /mala\s+suerte|varianza|rng/],
  ['time', /(?:por|falta\s+de|sin)\s+tiempo/],
  ['tech', /mal(?:a|as)?\s+techs?/],
  ['misplay', /misplays?|(?:error|fallo)\s+(?:mio|propio)/],
]

/** Finds the rival at the start of the text: the longest run of words that names a deck. */
function findDecks<D extends { name: string }>(words: string[], decks: readonly D[]): { used: number; decks: D[] } {
  const clean = (s: string) => fold(s).replace(/[’'.]/g, '')
  const named = decks.map((d) => ({ d, words: clean(d.name).split(/\s+/) }))
  for (let used = Math.min(words.length, 5); used > 0; used--) {
    const said = words.slice(0, used).map(clean).map((w) => w.replace(/,$/, ''))
    const same = named.filter((n) => n.words.join(' ') === said.join(' '))
    if (same.length) return { used, decks: [same[0].d] }
    const like = named.filter((n) => said.every((w) => w.length >= 3 && n.words.some((x) => x.startsWith(w))))
    if (like.length) return { used, decks: like.map((n) => n.d) }
  }
  return { used: 0, decks: [] }
}

/** `decks` in the order to prefer them (most played first). */
export function readRival<D extends { name: string }>(text: string, decks: readonly D[]): SpokenRival<D> {
  const words = text.split(/\s+/).filter(Boolean)
  const found = findDecks(words, decks)
  // «dragapult ex»: the suffix of the card is not part of the deck name nor of the note.
  let used = found.used
  if (used && /^ex,?$/i.test(words[used] ?? '')) used++
  let rest = words.slice(used).join(' ')
  const reasons: string[] = []
  for (const [reason, re] of SAID) {
    const m = fold(rest).match(new RegExp(`(?<=^|[\\s,.;])(?:${re.source})(?=$|[\\s,.;])`))
    if (!m) continue
    reasons.push(reason)
    rest = `${rest.slice(0, m.index)} ${rest.slice(m.index! + m[0].length)}`
  }
  return { decks: found.decks, reasons, lesson: tidy(rest).replace(/^(?:y|por)(?:\s+|$)/i, '').slice(0, 200) }
}
