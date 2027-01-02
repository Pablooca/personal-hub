/** How often a BO3 really ends in a tie, from the Limitless Labs file. Pure. */
import type { MetaFile } from './meta'

export interface TieRate {
  /** Ties per match, 0–1. */
  rate: number
  matches: number
  ties: number
  events: number
  /** Events of the current format, or the whole season while the format is too new. */
  scope: 'format' | 'season'
  updated: string
}

/** Fewer matches than this say little (±2 points): the whole season is used instead, and if that is short too, nothing. */
export const MIN_TIE_MATCHES = 2000

/**
 * Official events are BO3, and the file has the record (wins, losses, ties) of every player grouped by deck.
 * A match is in it twice, once per player, so matches and ties are half the sums; the rate is the same.
 * Agreed draws are included: Labs does not tell them apart, and they give the same points.
 */
export function bo3TieRate(file: MetaFile, min = MIN_TIE_MATCHES): TieRate | null {
  const of = (scope: TieRate['scope']): TieRate => {
    const events = file.events.filter((e) => scope === 'season' || e.format === file.current)
    let results = 0
    let ties = 0
    for (const d of file.decks)
      for (const e of events) {
        const v = d.ev[e.id]
        if (!v) continue
        results += v[2] + v[3] + v[4]
        ties += v[4]
      }
    return { rate: results ? ties / results : 0, matches: Math.round(results / 2), ties: Math.round(ties / 2), events: events.length, scope, updated: file.updated }
  }
  return [of('format'), of('season')].find((t) => t.matches >= min) ?? null
}

const n = (v: number) => v.toLocaleString('es-ES', { useGrouping: 'always' } as Intl.NumberFormatOptions)
export const tiePct = (rate: number) => `${(rate * 100).toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`
/** «14,5 % de empates: 4.840 de 33.354 partidas BO3 en 3 torneos del formato actual (Limitless Labs, 12/12/2026)» */
export const tieText = (t: TieRate) =>
  `${tiePct(t.rate)} de empates: ${n(t.ties)} de ${n(t.matches)} partidas BO3 en ${t.events} ${t.events === 1 ? 'torneo oficial' : 'torneos oficiales'} ${t.scope === 'format' ? 'del formato actual' : 'de la temporada (el formato actual aún tiene pocos)'} (Limitless Labs, ${t.updated.split('-').reverse().join('/')}; incluye empates pactados)`
