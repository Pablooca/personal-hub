/**
 * Mega Lucario ex study for "Road to Birmingham": every list of the archetype in the current
 * format (Delta Reign) with its round-by-round results, from Limitless.
 *
 *  - In person (Regionals / Internationals): labs.limitlesstcg.com, every Masters player of the
 *    archetype with full decklist and every round with the rival's archetype.
 *  - Online: play.limitlesstcg.com, public Standard events of 50+ players with decklists.
 *
 * Both Limitless archetypes are included: "Mega Lucario" and "Lucario Hariyama" (the Hariyama
 * build of the same deck).
 *
 *   node scripts/build-lucario-data.mjs                 # downloads everything (~15 min, polite pauses)
 *   node scripts/build-lucario-data.mjs --cache=<dir>   # reuses <dir>/labs.json and <dir>/online.json
 *
 * Writes src/data/pokemon/lucario.json
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const DECKS = ['mega-lucario-ex', 'lucario-hariyama']
// Current format: Delta Reign. Its in-person events, and online ones from its first major on.
const EVENTS = { '0081': 'Internacional São Paulo', '0082': 'Regional Stuttgart', '0083': 'Regional Las Vegas' }
const FROM = '2026-11-20'
const MIN_PLAYERS = 50
// Events that ban archetypes ("Dragapult-less") are not the real metagame.
const SPECIAL = /\b\w+-less\b/i

const cache = process.argv.find((a) => a.startsWith('--cache='))?.split('=')[1] ?? null
if (cache) mkdirSync(cache, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const read = (f) => (cache && existsSync(`${cache}/${f}`) ? JSON.parse(readFileSync(`${cache}/${f}`, 'utf8')) : null)
const keep = (f, v) => cache && writeFileSync(`${cache}/${f}`, JSON.stringify(v))

async function get(url) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } }).catch(() => null)
    if (r?.ok) return r.json()
    await sleep(3000)
  }
  throw new Error(`No se ha podido leer ${url}`)
}
const labs = async (path) => {
  const j = await get(`https://mew.limitlesstcg.com/labs/data/tcg/${path}`)
  if (!j.ok) throw new Error(path)
  return j.message
}
const play = (path) => get(`https://play.limitlesstcg.com/api/${path}`)

// ------------------------------------------------------------------ download
async function downloadLabs() {
  const out = read('labs.json') ?? { events: {}, players: {} }
  for (const ev of Object.keys(EVENTS)) {
    out.events[ev] ??= await labs(`tournament?id=${ev}&division=MA`)
    for (const deck of DECKS) {
      const players = await labs(`players?tournamentId=${ev}&division=MA&deckId=${deck}`)
      for (const p of players) {
        const key = `${ev}/${p.tp_id}`
        if (out.players[key]?.list) continue
        await sleep(700)
        const list = await labs(`decklist?tournamentId=${ev}&playerId=${p.tp_id}`).catch(() => null)
        await sleep(700)
        const matches = await labs(`matches?tournamentId=${ev}&playerId=${p.tp_id}`).catch(() => null)
        out.players[key] = { ev, deck, ...p, list, matches }
        keep('labs.json', out)
      }
    }
  }
  keep('labs.json', out)
  return out
}

async function downloadOnline() {
  const out = read('online.json') ?? { events: {} }
  const found = []
  for (let page = 1; page < 60; page++) {
    const list = await play(`tournaments?game=PTCG&format=STANDARD&limit=100&page=${page}`)
    if (!list.length) break
    found.push(...list.filter((t) => t.date.slice(0, 10) >= FROM && t.players >= MIN_PLAYERS))
    if (list.at(-1).date.slice(0, 10) < FROM) break
    await sleep(500)
  }
  for (const t of found) {
    if (out.events[t.id]) continue
    await sleep(600)
    const details = await play(`tournaments/${t.id}/details`).catch(() => null)
    if (!details) continue // retried on the next run
    if (!details.decklists || !details.isPublic) {
      out.events[t.id] = { skip: true, t }
      continue
    }
    const standings = await play(`tournaments/${t.id}/standings`).catch(() => null)
    if (!standings) continue
    const mine = standings.filter((p) => DECKS.includes(p.deck?.id))
    let pairings = []
    if (mine.length) {
      await sleep(600)
      pairings = await play(`tournaments/${t.id}/pairings`).catch(() => null)
      if (!pairings) continue
    }
    const deckOf = Object.fromEntries(standings.map((p) => [p.player, p.deck ?? null]))
    const names = new Set(mine.map((p) => p.player))
    out.events[t.id] = {
      t: { ...t, phases: details.phases, organizer: details.organizer?.name },
      players: mine,
      pairings: pairings.filter((p) => names.has(p.player1) || names.has(p.player2)).map((p) => ({ ...p, d1: deckOf[p.player1] ?? null, d2: deckOf[p.player2] ?? null })),
    }
    keep('online.json', out)
  }
  return out
}

// ----------------------------------------------------------------- transform
const decks = {}
const deckRef = (id, name, icons) => {
  if (!id) return null
  decks[id] ??= { name: name || id, icons: (Array.isArray(icons) ? icons : String(icons ?? '').split(' ')).filter(Boolean) }
  return id
}
const SECTION = { pokemon: 'pokemon', trainer: 'trainer', trainers: 'trainer', energy: 'energy' }
const cardsOf = (list) =>
  Object.entries(list ?? {}).flatMap(([sec, rows]) => (SECTION[sec] && Array.isArray(rows) ? rows.map((c) => [c.count, c.name, c.set ?? '', String(c.number ?? ''), SECTION[sec]]) : []))
const pad = (id) => String(id).padStart(4, '0')
const isoDate = (labsDate, fallback) => {
  // "December 4–6, 2026" → last day
  const m = String(labsDate).match(/([A-Za-z]+)\s+(\d+)(?:\s*[–-]\s*(?:([A-Za-z]+)\s+)?(\d+))?,\s*(\d{4})/)
  if (!m) return fallback
  const month = new Date(`${m[3] ?? m[1]} 1, 2000`).getMonth() + 1
  return `${m[5]}-${String(month).padStart(2, '0')}-${String(m[4] ?? m[2]).padStart(2, '0')}`
}

function fromLabs(raw) {
  const events = []
  const lists = []
  for (const [ev, name] of Object.entries(EVENTS)) {
    const t = raw.events[ev]
    events.push({ id: ev, kind: 'regional', name, date: isoDate(t?.date, ''), players: t?.players ?? 0 })
  }
  for (const p of Object.values(raw.players)) {
    const cards = cardsOf(p.list)
    if (!cards.length) continue
    deckRef(p.deck, p.deck === 'lucario-hariyama' ? 'Lucario Hariyama' : 'Mega Lucario', p.deck === 'lucario-hariyama' ? 'lucario-mega hariyama' : 'lucario-mega')
    const rounds = (p.matches ?? [])
      .filter((m) => m.completed)
      .map((m) => {
        const me = m.p1_id === p.tp_id ? 1 : 2
        const o = me === 1 ? 2 : 1
        const oppId = m[`p${o}_id`]
        // No rival: a bye (won) or a late registration (winner -1, lost).
        if (!oppId) return { r: m.round, ph: m.phase, res: m.winner === p.tp_id ? 'W' : 'L', deck: null, opp: '', bye: true }
        return {
          r: m.round,
          ph: m.phase,
          res: m.winner === 0 ? 'T' : m.winner === p.tp_id ? 'W' : 'L',
          deck: deckRef(m[`p${o}_deck`], m[`p${o}_deck_name`], m[`p${o}_icons`]),
          opp: m[`p${o}_name`] ?? '',
          oid: pad(oppId),
        }
      })
      .sort((a, b) => a.r - b.r)
    lists.push({
      id: `${p.ev}-${p.tp_id}`,
      ev: p.ev,
      player: p.name,
      country: p.country ?? '',
      place: p.placement ?? null,
      w: p.wins,
      l: p.losses,
      t: p.ties,
      stage: p.topcut ? 'top' : p.day2 ? 'day2' : null,
      variant: p.deck,
      cards,
      pid: pad(p.tp_id),
      rounds,
    })
  }
  return { events, lists }
}

function fromOnline(raw) {
  const events = []
  const lists = []
  for (const e of Object.values(raw.events)) {
    if (e.skip || !e.players?.length || SPECIAL.test(e.t.name)) continue
    const t = e.t
    const elim = (t.phases ?? []).filter((ph) => ph.type === 'SINGLE_ELIMINATION').reduce((a, ph) => a + ph.rounds, 0)
    const top = elim ? 2 ** elim : 0
    const swiss = new Set((t.phases ?? []).filter((ph) => ph.type === 'SWISS').map((ph) => ph.phase))
    const bo3 = new Set((t.phases ?? []).filter((ph) => ph.mode === 'BO3').map((ph) => ph.phase))
    events.push({ id: t.id, kind: 'online', name: t.name, date: t.date.slice(0, 10), players: t.players })
    for (const p of e.players) {
      const cards = cardsOf(p.decklist)
      if (!cards.length) continue
      deckRef(p.deck.id, p.deck.name, p.deck.icons)
      const rounds = e.pairings
        .filter((m) => m.player1 === p.player || m.player2 === p.player)
        .map((m) => {
          const me = m.player1 === p.player ? 1 : 2
          const opp = me === 1 ? m.player2 : m.player1
          const od = me === 1 ? m.d2 : m.d1
          if (!opp) return { r: m.round, ph: m.phase, res: m.winner === p.player ? 'W' : 'L', deck: null, opp: '', bye: true }
          // games: { "1": { winner: "user" }, … } — 0 is a tied game.
          const gs = Object.values(m.games ?? {})
          const score = bo3.has(m.phase) && gs.length ? `${gs.filter((g) => g.winner === p.player).length}-${gs.filter((g) => g.winner === opp).length}` : undefined
          return {
            r: m.round,
            ph: swiss.has(m.phase) ? m.phase : 3,
            res: m.winner === 0 ? 'T' : m.winner === p.player ? 'W' : 'L',
            deck: od ? deckRef(od.id, od.name, od.icons) : null,
            opp,
            ...(score ? { score } : {}),
            oid: opp,
          }
        })
        .filter((r) => r.bye || r.res)
        .sort((a, b) => a.r - b.r)
      lists.push({
        id: `${t.id}-${p.player}`,
        ev: t.id,
        player: p.name,
        country: p.country ?? '',
        place: p.placing ?? null,
        w: p.record?.wins ?? 0,
        l: p.record?.losses ?? 0,
        t: p.record?.ties ?? 0,
        stage: top && p.placing && p.placing <= top ? 'top' : null,
        variant: p.deck.id,
        cards,
        pid: p.player,
        rounds,
      })
    }
  }
  return { events, lists }
}

const a = fromLabs(await downloadLabs())
const b = fromOnline(await downloadOnline())
const out = {
  updated: new Date().toISOString().slice(0, 10),
  format: 'TEF-DLR',
  decks,
  events: [...a.events, ...b.events].sort((x, y) => y.date.localeCompare(x.date)),
  lists: [...a.lists, ...b.lists],
}
writeFileSync(new URL('../src/data/pokemon/lucario.json', import.meta.url), JSON.stringify(out))
const rounds = out.lists.reduce((s, l) => s + l.rounds.filter((r) => !r.bye).length, 0)
console.log({ events: out.events.length, inPerson: a.lists.length, online: b.lists.length, rounds })
