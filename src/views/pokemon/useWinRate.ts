import { useMemo, useState } from 'react'
import { familyOf } from '../../lib/pokemon/family'
import { matchesOf } from '../../lib/pokemon/stats'
import { expectedWin, type ExpectedWin } from '../../lib/pokemon/winRate'
import type { Tournament } from '../../lib/types'
import { useData } from '../../state/data'

const key = (tid: string) => `ph-win-rate:${tid}`
function read(tid: string): number | null {
  try {
    const n = Number(localStorage.getItem(key(tid)))
    return n >= 10 && n <= 90 ? n : null
  } catch {
    return null
  }
}

export interface WinRate {
  pct: number
  auto: ExpectedWin
  /** Chosen by hand for this tournament (kept on this device). */
  custom: boolean
  /** null = back to my own record. */
  set: (pct: number | null) => void
}

/** Chance of winning a round in this tournament: mine with that deck (all its versions) or team, or the one I set. */
export function useWinRate(t: Tournament): WinRate {
  const { data } = useData()
  const [saved, setSaved] = useState(() => read(t.id))
  const auto = useMemo(() => {
    const decks = t.deck_id ? new Set([t.deck_id, ...familyOf(data.tcg_decks, t.deck_id).map((d) => d.id)]) : null
    const ms = matchesOf(data.tournaments, data.tournament_rounds, data.pokemon_matches)
    return expectedWin(ms.filter((m) => m.t.game === t.game && (t.game === 'tcg' ? !!m.t.deck_id && !!decks?.has(m.t.deck_id) : !!t.team_id && m.t.team_id === t.team_id)))
  }, [data.tcg_decks, data.tournaments, data.tournament_rounds, data.pokemon_matches, t.game, t.deck_id, t.team_id])
  function set(pct: number | null) {
    setSaved(pct)
    try {
      if (pct === null) localStorage.removeItem(key(t.id))
      else localStorage.setItem(key(t.id), String(pct))
    } catch {
      /* ignore */
    }
  }
  return { pct: saved ?? auto.pct, auto, custom: saved !== null, set }
}
