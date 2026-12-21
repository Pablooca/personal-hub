import { useMemo } from 'react'
import type { MetaFile } from '../../lib/pokemon/meta'
import { matchSession, reasonsOf, tournamentSession, type LogEntry } from '../../lib/pokemon/quickLog'
import { roundFormat, wasPlayed } from '../../lib/pokemon/stats'
import type { PokemonMatch, Tournament, TournamentRound } from '../../lib/types'
import { useData } from '../../state/data'
import { ARCHETYPE } from '../pokemon/data'
import { labsIdOf } from './shared'

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

type RivalRow = Pick<PokemonMatch, 'opponent_archetype' | 'opponent_icons' | 'opponent_deck_name'>

/** Who the rival was: Labs archetype when known, else the app archetype or the custom name. */
export function rivalOf(file: MetaFile, r: RivalRow): { rival: string; rivalName: string; rivalIcons: string[] } {
  const labs = labsIdOf(file, r)
  const deck = labs ? file.decks.find((d) => d.id === labs) : undefined
  if (deck) return { rival: deck.id, rivalName: deck.name, rivalIcons: deck.icons }
  if (r.opponent_archetype === 'other' && r.opponent_deck_name.trim()) return { rival: `custom:${fold(r.opponent_deck_name)}`, rivalName: r.opponent_deck_name.trim(), rivalIcons: r.opponent_icons }
  const app = r.opponent_archetype ? ARCHETYPE.get(r.opponent_archetype) : undefined
  if (app) return { rival: `app:${app.id}`, rivalName: app.name, rivalIcons: app.icons }
  return { rival: '', rivalName: '', rivalIcons: [] }
}

export function matchEntry(file: MetaFile, m: PokemonMatch): LogEntry {
  return {
    key: `m:${m.id}`, source: 'match', id: m.id, date: m.date, created: m.created_at, deckId: m.deck_id, format: m.format, result: m.result, games: m.games,
    first: m.went_first ?? m.games[0]?.first ?? null, session: matchSession(m.session), ...rivalOf(file, m), reasons: reasonsOf(m), lesson: m.lesson ?? '', mulls: m.mulligans ?? 0, oppMulls: m.opp_mulligans ?? 0, tournamentId: null, round: null,
  }
}

export function roundEntry(file: MetaFile, t: Tournament, r: TournamentRound): LogEntry | null {
  if (!wasPlayed(r) || (r.result !== 'win' && r.result !== 'loss' && r.result !== 'tie')) return null
  return {
    key: `r:${r.id}`, source: 'round', id: r.id, date: t.date, created: r.created_at, deckId: t.deck_id, format: roundFormat(t, r), result: r.result, games: r.games,
    first: r.went_first ?? r.games[0]?.first ?? null, session: tournamentSession(t.category, t.mode), ...rivalOf(file, r), reasons: reasonsOf(r), lesson: r.lesson ?? '', mulls: r.mulligans ?? 0, oppMulls: r.opp_mulligans ?? 0,
    tournamentId: t.id, round: r.phase === 'swiss' ? r.number : null,
  }
}

/** Every TCG game I logged (loose matches and tournament rounds), newest first. */
export function useLogEntries(file: MetaFile): LogEntry[] {
  const { data } = useData()
  return useMemo(() => {
    const out: LogEntry[] = []
    for (const m of data.pokemon_matches) if (m.game === 'tcg') out.push(matchEntry(file, m))
    const ts = new Map(data.tournaments.filter((t) => t.game === 'tcg').map((t) => [t.id, t]))
    for (const r of data.tournament_rounds) {
      const t = ts.get(r.tournament_id)
      const e = t && roundEntry(file, t, r)
      if (e) out.push(e)
    }
    return out.sort((a, b) => b.date.localeCompare(a.date) || b.created.localeCompare(a.created))
  }, [file, data.pokemon_matches, data.tournaments, data.tournament_rounds])
}

const KEY = 'ph-bham-reasons'
/** Custom loss reasons I added (kept on this device; the ones used also come from the data). */
export function readCustomReasons(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}
export function saveCustomReasons(list: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* private mode */
  }
}
