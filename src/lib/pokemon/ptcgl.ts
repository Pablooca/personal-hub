/**
 * Pokémon TCG Live game log parser. Rebuilds the game step by step: coin toss, turns, both
 * boards (Active, Bench, evolutions, switches, energy and tools, damage), the Stadium, Prize
 * cards left, my known hand and the discard piles. Pure, English PTCGL export format.
 *
 * A log is a list of actions: a main line ("Pablooca played Ultra Ball.") followed by detail
 * lines that start with "-" and card lists that start with "•". Each main line is one step.
 */
export interface Mon {
  name: string
  damage: number
  energy: string[]
  tools: string[]
  /** Pre-evolutions under it, oldest first (Duskull, Dusclops under Dusknoir). */
  under: string[]
}
export interface Side {
  name: string
  active: Mon | null
  bench: Mon[]
  prizes: number
  /** Cards known to be in hand (only mine are revealed in the export). */
  hand: string[]
  /** Hand size, when the log lets us follow it. */
  handSize: number
  discard: string[]
}
export interface Board {
  me: Side
  opp: Side
  stadium: string | null
}
export type StepKind = 'setup' | 'coin' | 'turn' | 'draw' | 'play' | 'evolve' | 'attach' | 'switch' | 'attack' | 'ko' | 'prize' | 'stadium' | 'end' | 'other'
export interface Step {
  /** Index of the step in the game. */
  i: number
  /** Index of the turn it belongs to (0 = setup). */
  turn: number
  who: 'me' | 'opp' | null
  kind: StepKind
  line: string
  /** Detail lines and revealed cards, as written. */
  details: string[]
  /** Board after this step. */
  board: Board
  /** Cards this step acts on (played, evolved, attached to, attacking, switched in), after the step. */
  focus: { who: 'me' | 'opp'; name: string }[]
  /** Damage dealt in this step. */
  hit: { who: 'me' | 'opp'; name: string; amount: number }[]
  /** Pokémon Knocked Out in this step. */
  ko: { who: 'me' | 'opp'; name: string }[]
}
export interface Turn {
  index: number
  label: string
  who: 'me' | 'opp' | null
  /** Number of the turn for its player (1, 2, …); 0 = setup. */
  number: number
  first: number
  last: number
}
export interface ParsedLog {
  player: string
  opponent: string
  steps: Step[]
  turns: Turn[]
  /** I won the opening coin toss; null when unknown. */
  wonCoin: boolean | null
  /** I went first; null when unknown. */
  wentFirst: boolean | null
  result: 'win' | 'loss' | 'tie' | null
  /** Distinct Pokémon seen on each side, in order of appearance. */
  oppPokemon: string[]
  myPokemon: string[]
  /** Everything the opponent played (Pokémon and Trainers), for archetype detection. */
  oppCards: string[]
}

export const DEFAULT_PLAYER = 'Pablooca'
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const clone = (b: Board): Board => structuredClone(b)
const side = (name: string): Side => ({ name, active: null, bench: [], prizes: 6, hand: [], handSize: 0, discard: [] })
const mon = (name: string): Mon => ({ name, damage: 0, energy: [], tools: [], under: [] })

/** Player names in the log: whoever drew the opening hand or appears with "'s Turn". */
export function playersOf(text: string): string[] {
  const names = new Set<string>()
  for (const m of text.matchAll(/^\s*(.+?) drew 7 cards for the opening hand\./gm)) names.add(m[1].trim())
  for (const m of text.matchAll(/^\s*(.+?)'s Turn\s*$/gm)) names.add(m[1].trim())
  for (const m of text.matchAll(/^\s*(.+?) (?:won the coin toss|chose (?:heads|tails))/gm)) names.add(m[1].trim())
  return [...names]
}

/** Is this text a PTCGL game log? */
export const isPtcglLog = (text: string) => /drew 7 cards for the opening hand|'s Turn\s*$/m.test(text) && playersOf(text).length >= 2

/** Parse a log. `player` is me; if absent, the first name that is not the opponent. */
export function parseLog(text: string, player = DEFAULT_PLAYER): ParsedLog {
  const names = playersOf(text)
  const me = names.find((n) => n.toLowerCase() === player.toLowerCase()) ?? names[1] ?? player
  const opp = names.find((n) => n !== me) ?? 'Rival'
  const P = `(${esc(me)}|${esc(opp)})`
  const whoOf = (n: string | undefined): 'me' | 'opp' | null => (n === me ? 'me' : n === opp ? 'opp' : null)

  const board: Board = { me: side(me), opp: side(opp), stadium: null }
  const sideOf = (w: 'me' | 'opp') => (w === 'me' ? board.me : board.opp)
  const steps: Step[] = []
  const turns: Turn[] = []
  const oppPokemon: string[] = []
  const myPokemon: string[] = []
  const oppCards: string[] = []
  const seen = (w: 'me' | 'opp', name: string, pokemon = true) => {
    const list = w === 'me' ? myPokemon : oppPokemon
    if (pokemon && !list.includes(name)) list.push(name)
    if (w === 'opp' && !oppCards.includes(name)) oppCards.push(name)
  }
  let wentFirst: boolean | null = null
  let wonCoin: boolean | null = null
  let winner: 'me' | 'opp' | 'tie' | null = null
  let turnIdx = -1
  let turnWho: 'me' | 'opp' | null = null
  const perPlayer = { me: 0, opp: 0 }

  const fromHand = (s: Side, card: string) => {
    const k = s.hand.indexOf(card)
    if (k >= 0) s.hand.splice(k, 1)
    if (s.handSize > 0) s.handSize--
  }
  const toHand = (s: Side, cards: string[], count = cards.length) => {
    if (s.name === me) s.hand.push(...cards)
    s.handSize += count
  }
  const find = (s: Side, name: string): { m: Mon; where: 'active' | number } | null => {
    if (s.active?.name === name) return { m: s.active, where: 'active' }
    const k = s.bench.findIndex((b) => b.name === name)
    return k >= 0 ? { m: s.bench[k], where: k } : null
  }
  const toActive = (s: Side, name: string) => {
    const k = s.bench.findIndex((b) => b.name === name)
    if (k < 0) return
    const [m] = s.bench.splice(k, 1)
    if (s.active) s.bench.push(s.active)
    s.active = m
  }
  const removeMon = (s: Side, name: string) => {
    const f = find(s, name)
    if (!f) return
    s.discard.push(...f.m.under, f.m.name, ...f.m.energy, ...f.m.tools)
    if (f.where === 'active') s.active = null
    else s.bench.splice(f.where, 1)
  }

  // Group lines into actions.
  const actions: { line: string; details: string[] }[] = []
  // TCG Live mixes straight and curly apostrophes ("on Pablooca’s Groudon").
  for (const raw of text.replace(/\r/g, '').replace(/[’‘]/g, "'").split('\n')) {
    const line = raw.trim()
    if (!line) continue
    if ((line.startsWith('-') || line.startsWith('•')) && actions.length) actions.at(-1)!.details.push(line)
    else actions.push({ line, details: [] })
  }
  const bullets = (details: string[], from = 0) => {
    for (let k = from; k < details.length; k++) if (details[k].startsWith('•')) return details[k].replace(/^•\s*/, '').split(/,\s*/).map((c) => c.trim()).filter(Boolean)
    return []
  }

  let focus: Step['focus'] = []
  let hit: Step['hit'] = []
  let ko: Step['ko'] = []
  /** Main line of the action being applied (for detail lines such as Energy Switch's attachment). */
  let parent = ''
  const apply = (line: string, details: string[], top: boolean): { who: 'me' | 'opp' | null; kind: StepKind } => {
    let m: RegExpMatchArray | null
    const L = line.replace(/^-\s*/, '')
    const count = (n: string) => (n === 'a' ? 1 : Number(n))
    if (top && /^Setup$/i.test(L)) {
      turnIdx++
      turnWho = null
      turns.push({ index: turnIdx, label: 'Preparación', who: null, number: 0, first: steps.length, last: steps.length })
      return { who: null, kind: 'setup' }
    }
    if (top && (m = L.match(new RegExp(`^${P}'s Turn$`)))) {
      const w = whoOf(m[1])!
      turnIdx++
      turnWho = w
      perPlayer[w]++
      if (wentFirst === null && turns.every((t) => t.who === null)) wentFirst = w === 'me'
      turns.push({ index: turnIdx, label: `Turno ${perPlayer[w]} de ${m[1]}`, who: w, number: perPlayer[w], first: steps.length, last: steps.length })
      return { who: w, kind: 'turn' }
    }
    if ((m = L.match(new RegExp(`^${P} won the coin toss`)))) {
      wonCoin = whoOf(m[1]) === 'me'
      return { who: whoOf(m[1]), kind: 'coin' }
    }
    if ((m = L.match(new RegExp(`^${P} chose (heads|tails)`)))) return { who: whoOf(m[1]), kind: 'coin' }
    if ((m = L.match(new RegExp(`^${P} decided to go (first|second)`)))) {
      const w = whoOf(m[1])
      wentFirst = (w === 'me') === (m[2] === 'first')
      return { who: w, kind: 'coin' }
    }
    if ((m = L.match(new RegExp(`^${P} drew 7 cards for the opening hand`)))) {
      const w = whoOf(m[1])!
      const s = sideOf(w)
      s.hand = []
      s.handSize = 0
      toHand(s, bullets(details), 7)
      return { who: w, kind: 'draw' }
    }
    if ((m = L.match(new RegExp(`^${P} drew (\\d+|a) cards?(?: for the opening hand)?\\.?`)))) {
      const w = whoOf(m[1])!
      const n = m[2] === 'a' ? 1 : Number(m[2])
      toHand(sideOf(w), bullets(details), n)
      return { who: w, kind: 'draw' }
    }
    if ((m = L.match(new RegExp(`^${P} drew (.+?)\\.$`)))) {
      const w = whoOf(m[1])!
      toHand(sideOf(w), [m[2]], 1)
      return { who: w, kind: 'draw' }
    }
    if ((m = L.match(new RegExp(`^${P} (?:put|moved) (\\d+|a) cards? (?:into|in) their hand`)))) {
      const w = whoOf(m[1])!
      toHand(sideOf(w), bullets(details), m[2] === 'a' ? 1 : Number(m[2]))
      return { who: w, kind: 'draw' }
    }
    if ((m = L.match(new RegExp(`^${P} played (.+?) to the Active Spot\\.`)))) {
      const w = whoOf(m[1])!
      const s = sideOf(w)
      fromHand(s, m[2])
      if (s.active) s.bench.push(s.active)
      s.active = mon(m[2])
      focus.push({ who: w, name: m[2] })
      seen(w, m[2])
      return { who: w, kind: 'play' }
    }
    if ((m = L.match(new RegExp(`^${P} played (.+?) to the Bench\\.`)))) {
      const w = whoOf(m[1])!
      const s = sideOf(w)
      fromHand(s, m[2])
      s.bench.push(mon(m[2]))
      focus.push({ who: w, name: m[2] })
      seen(w, m[2])
      return { who: w, kind: 'play' }
    }
    if ((m = L.match(new RegExp(`^${P} played (.+?) to the Stadium spot\\.`)))) {
      const w = whoOf(m[1])!
      fromHand(sideOf(w), m[2])
      if (board.stadium) {
        const owner = board.me.name === m[1] ? board.me : board.opp
        owner.discard.push(board.stadium)
      }
      board.stadium = m[2]
      seen(w, m[2], false)
      return { who: w, kind: 'stadium' }
    }
    if ((m = L.match(new RegExp(`^${P}'s (.+?) evolved (?:into|to) (.+?)(?: in the Active Spot| on the Bench)?\\.`))) || (m = L.match(new RegExp(`^${P} evolved (.+?) (?:into|to) (.+?)(?: in the Active Spot| on the Bench)?\\.`)))) {
      const w = whoOf(m[1])!
      const s = sideOf(w)
      fromHand(s, m[3])
      const f = find(s, m[2])
      // The pre-evolution stays under the new card, with its damage and attachments.
      if (f) {
        f.m.under.push(f.m.name)
        f.m.name = m[3]
      }
      focus.push({ who: w, name: m[3] })
      seen(w, m[3])
      return { who: w, kind: 'evolve' }
    }
    if ((m = L.match(new RegExp(`^${P}'s (.+?) was switched with ${P}'s (.+?) to become the Active Pokémon`)))) {
      const w = whoOf(m[1])!
      toActive(sideOf(w), m[2])
      focus.push({ who: w, name: m[2] })
      return { who: w, kind: 'switch' }
    }
    if ((m = L.match(new RegExp(`^${P}'s (.+?) is now in the Active Spot`)))) {
      const w = whoOf(m[1])!
      const s = sideOf(w)
      if (s.active?.name !== m[2]) toActive(s, m[2])
      focus.push({ who: w, name: m[2] })
      return { who: w, kind: 'switch' }
    }
    if ((m = L.match(new RegExp(`^${P} retreated (.+?) to the Bench`)))) {
      const w = whoOf(m[1])!
      const s = sideOf(w)
      if (s.active?.name === m[2]) {
        s.bench.push(s.active)
        s.active = null
      }
      return { who: w, kind: 'switch' }
    }
    if ((m = L.match(new RegExp(`^${P} attached (.+?) to (?:${P}'s )?(.+?)(?: in the Active Spot| on the Bench)?\\.`)))) {
      const w = whoOf(m[1])!
      const s = sideOf(w)
      const tw = m[3] ? whoOf(m[3])! : w
      if (!top && /Energy Switch/i.test(parent)) {
        // Moved from another of their Pokémon, not from the hand.
        for (const o of [s.active, ...s.bench]) {
          const k = o && o.name !== m[4] ? o.energy.indexOf(m[2]) : -1
          if (o && k >= 0) {
            o.energy.splice(k, 1)
            break
          }
        }
      } else if (top || !/Crispin|from (?:their|the) (?:deck|discard)/i.test(parent + L)) fromHand(s, m[2])
      const target = find(sideOf(tw), m[4])
      if (target) {
        ;(/energy/i.test(m[2]) ? target.m.energy : target.m.tools).push(m[2])
        focus.push({ who: tw, name: m[4] })
      }
      seen(w, m[2], false)
      return { who: w, kind: 'attach' }
    }
    if ((m = L.match(new RegExp(`^${P}'s (.+?) used (.+?)(?: on ${P}'s (.+?) for (\\d+) damage)?\\.`)))) {
      const w = whoOf(m[1])!
      focus.push({ who: w, name: m[2] })
      if (m[4] && m[6]) {
        const tw = whoOf(m[4])!
        const t = find(sideOf(tw), m[5])
        if (t) t.m.damage += Number(m[6])
        hit.push({ who: tw, name: m[5], amount: Number(m[6]) })
      }
      return { who: w, kind: 'attack' }
    }
    if ((m = L.match(new RegExp(`^${P}'s (.+?) (?:took|was dealt) (\\d+) damage`)))) {
      const tw = whoOf(m[1])!
      const t = find(sideOf(tw), m[2])
      if (t) t.m.damage += Number(m[3])
      hit.push({ who: tw, name: m[2], amount: Number(m[3]) })
      return { who: tw, kind: 'attack' }
    }
    if ((m = L.match(new RegExp(`^${P}'s (.+?) (?:healed|was healed) (?:of )?(\\d+) damage`)))) {
      const t = find(sideOf(whoOf(m[1])!), m[2])
      if (t) t.m.damage = Math.max(0, t.m.damage - Number(m[3]))
      return { who: whoOf(m[1]), kind: 'other' }
    }
    if ((m = L.match(new RegExp(`^${P}'s (.+?) was Knocked Out`)))) {
      const w = whoOf(m[1])!
      removeMon(sideOf(w), m[2])
      ko.push({ who: w, name: m[2] })
      return { who: w, kind: 'ko' }
    }
    if ((m = L.match(new RegExp(`^${P} took (a|\\d+) Prize cards?`)))) {
      const w = whoOf(m[1])!
      const s = sideOf(w)
      const n = m[2] === 'a' ? 1 : Number(m[2])
      s.prizes = Math.max(0, s.prizes - n)
      toHand(s, bullets(details), n)
      return { who: w, kind: 'prize' }
    }
    if ((m = L.match(new RegExp(`^${P} discarded (\\d+|a) cards?`)))) {
      const w = whoOf(m[1])!
      const s = sideOf(w)
      const cards = bullets(details)
      for (const c of cards) fromHand(s, c)
      if (!cards.length) s.handSize = Math.max(0, s.handSize - (m[2] === 'a' ? 1 : Number(m[2])))
      s.discard.push(...cards)
      return { who: w, kind: 'other' }
    }
    if ((m = L.match(new RegExp(`^${P} discarded (.+?)(?: from .+)?\\.$`)))) {
      const w = whoOf(m[1])!
      const s = sideOf(w)
      fromHand(s, m[2])
      s.discard.push(m[2])
      return { who: w, kind: 'other' }
    }
    if ((m = L.match(new RegExp(`${P} (?:wins|won the game)`)))) {
      winner = whoOf(m[1])
      return { who: winner, kind: 'end' }
    }
    if ((m = L.match(new RegExp(`^${P} conceded`)))) {
      winner = whoOf(m[1]) === 'me' ? 'opp' : 'me'
      return { who: whoOf(m[1]), kind: 'end' }
    }
    if (/\b(?:tie|draw)\b.*game|game ended in a (?:tie|draw)/i.test(L)) {
      winner = 'tie'
      return { who: null, kind: 'end' }
    }
    if ((m = L.match(new RegExp(`^${P} put (\\d+) damage counters? on ${P}'s (.+?)\\.`)))) {
      // TCG Live sometimes labels the wrong owner (Sand Stream): fall back to the other side.
      let tw = whoOf(m[3])!
      if (!find(sideOf(tw), m[4]) && find(sideOf(tw === 'me' ? 'opp' : 'me'), m[4])) tw = tw === 'me' ? 'opp' : 'me'
      const t = find(sideOf(tw), m[4])
      const amount = Number(m[2]) * 10
      if (t) t.m.damage += amount
      hit.push({ who: tw, name: m[4], amount })
      return { who: whoOf(m[1]), kind: 'attack' }
    }
    if ((m = L.match(new RegExp(`^(.+?) was added to ${P}'s hand`)))) {
      // Named Prize cards (only mine): the count was already added by "took N Prize cards".
      const w = whoOf(m[2])!
      if (w === 'me' && !/^A card$/i.test(m[1])) board.me.hand.push(m[1])
      return { who: w, kind: 'prize' }
    }
    if ((m = L.match(new RegExp(`^${P} (?:put (\\d+|a) cards? on the (?:bottom|top) of|shuffled (\\d+|a) cards? into) their deck`)))) {
      const w = whoOf(m[1])!
      const s = sideOf(w)
      const cards = bullets(details)
      const n = count(m[2] ?? m[3])
      for (const c of cards) fromHand(s, c)
      if (!cards.length) s.handSize = Math.max(0, s.handSize - n)
      return { who: w, kind: 'other' }
    }
    if ((m = L.match(new RegExp(`^${P} shuffled their hand into their deck`)))) {
      const s = sideOf(whoOf(m[1])!)
      s.hand = []
      s.handSize = 0
      return { who: whoOf(m[1]), kind: 'other' }
    }
    if ((m = L.match(new RegExp(`^${P} moved ${P}'s (\\d+) cards? to their hand`)))) {
      const w = whoOf(m[1])!
      toHand(sideOf(w), bullets(details), Number(m[3]))
      return { who: w, kind: 'draw' }
    }
    if ((m = L.match(new RegExp(`^${P} moved ${P}'s (.+?) to their hand`)))) {
      // Back from the discard pile (Night Stretcher, Super Rod…).
      const w = whoOf(m[1])!
      const s = sideOf(w)
      const k = s.discard.lastIndexOf(m[3])
      if (k >= 0) s.discard.splice(k, 1)
      toHand(s, [m[3]], 1)
      return { who: w, kind: 'draw' }
    }
    if ((m = L.match(new RegExp(`^${P} played (.+?)\\.$`)))) {
      const w = whoOf(m[1])!
      const s = sideOf(w)
      fromHand(s, m[2])
      s.discard.push(m[2])
      seen(w, m[2], false)
      return { who: w, kind: 'play' }
    }
    if ((m = L.match(new RegExp(`^${P}`)))) return { who: whoOf(m[1]), kind: 'other' }
    return { who: turnWho, kind: 'other' }
  }

  for (const a of actions) {
    focus = []
    hit = []
    ko = []
    parent = a.line
    const r = apply(a.line, a.details, true)
    // Detail lines that are actions of their own ("- Pablooca drew Mega Kangaskhan ex.").
    for (let k = 0; k < a.details.length; k++) {
      const d = a.details[k]
      if (!d.startsWith('-')) continue
      apply(d, a.details.slice(k + 1, k + 2).filter((x) => x.startsWith('•')), false)
    }
    if (turnIdx < 0) {
      turnIdx = 0
      turns.push({ index: 0, label: 'Preparación', who: null, number: 0, first: 0, last: 0 })
    }
    steps.push({ i: steps.length, turn: turnIdx, who: r.who, kind: r.kind, line: a.line, details: a.details, board: clone(board), focus, hit, ko })
    focus = []
    hit = []
    ko = []
    turns[turnIdx].last = steps.length - 1
  }
  return {
    player: me,
    opponent: opp,
    steps,
    turns,
    wonCoin,
    wentFirst,
    result: winner === 'me' ? 'win' : winner === 'opp' ? 'loss' : winner === 'tie' ? 'tie' : null,
    oppPokemon,
    myPokemon,
    oppCards,
  }
}

// ---------------------------------------------------------------- archetype
const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/^[\w.]+'s\s+/, '') // "N's Zoroark" → "zoroark"
    .replace(/\b(mega|ex|v|vstar|vmax|gx)\b/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** Root of an evolution line ("dusknoir" → "duskull"); `prevo` maps an evolved species to its pre-evolution. */
export function rootSpecies(name: string, prevo: Readonly<Record<string, string>>): string {
  let cur = name
  for (let k = 0; k < 3 && prevo[cur]; k++) cur = prevo[cur]
  return cur
}

/**
 * Most likely archetype of the Pokémon seen: a deck icon counts as seen when any Pokémon of
 * its evolution line was played (Honedge → Doublade). The deck whose icons are all seen wins;
 * among equals, the one with more icons matched and then the more played one.
 */
export function detectArchetype<D extends { id: string; name: string; icons: string[]; share?: number }>(decks: readonly D[], pokemon: readonly string[], prevo: Readonly<Record<string, string>> = {}): D | null {
  const exact = new Set(pokemon.map(slug))
  const roots = new Set([...exact].map((s) => rootSpecies(s, prevo)))
  let best: { d: D; score: number } | null = null
  for (const d of decks) {
    if (!d.icons.length || d.id === 'other') continue
    let hits = 0
    for (const icon of d.icons) {
      const base = icon.replace(/-(mega|mega-x|mega-y|galar|alola|hisui|paldea)$/, '')
      if (exact.has(icon) || exact.has(base)) hits += 1
      else if (roots.has(rootSpecies(base, prevo))) hits += 0.9 // only the line seen so far
    }
    if (!hits) continue
    const score = (hits / d.icons.length) * 10 + hits + (d.share ?? 0) / 100
    if (!best || score > best.score) best = { d, score }
  }
  return best?.d ?? null
}
