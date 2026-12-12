/**
 * Metagame data for "Road to Birmingham" from Limitless Labs (Masters, every player of each event).
 * For each event of the season: archetypes with players, Day 2 players and records, and the
 * matchup counts between archetypes (from the public matchup pages).
 *
 *   node scripts/build-birmingham-meta.mjs                 # downloads everything (~10 min, polite pauses)
 *   node scripts/build-birmingham-meta.mjs --cache=<dir>   # also reads/writes <dir>/<event>.json to resume
 *
 * Writes src/data/pokemon/birmingham-meta.json
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

// Events of the 2026-27 season and the format they were played in.
const EVENTS = {
  '0072': 'PBL', '0073': '30C', '0074': '30C', '0075': '30C', '0076': '30C', '0077': '30C',
  '0078': '30C', '0079': '30C', '0080': '30C', '0081': 'DRI', '0082': 'DRI', '0083': 'DRI',
}
const FORMATS = { PBL: 'Pitch Black', '30C': '30th Celebration', DRI: 'Delta Reign' }
const cache = process.argv.find((a) => a.startsWith('--cache='))?.split('=')[1]
if (cache) mkdirSync(cache, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function page(path) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(`https://labs.limitlesstcg.com/${path}`, { headers: { 'user-agent': 'Mozilla/5.0' } }).catch(() => null)
    if (r?.ok) return r.text()
    await sleep(3000)
  }
  throw new Error(`No se ha podido leer ${path}`)
}
/** SvelteKit embeds the API responses in the page: { url → message }. */
function embedded(html) {
  const out = {}
  for (const m of html.matchAll(/<script type="application\/json"[^>]*data-url="([^"]+)"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      out[m[1].replace(/&amp;/g, '&')] = JSON.parse(JSON.parse(m[2]).body).message
    } catch {
      /* not an API response */
    }
  }
  return out
}
const find = (e, part) => Object.entries(e).find(([k]) => k.includes(part))?.[1]

async function event(id) {
  const file = cache && `${cache}/${id}.json`
  if (file && existsSync(file)) {
    const old = JSON.parse(readFileSync(file, 'utf8'))
    if (!old.cut) old.cut = await cutOf(id)
    return old
  }
  const e = embedded(await page(`${id}/decks`))
  const tournament = find(e, '/tournament?')
  const decks = Object.values(e).find(Array.isArray)
  const matchups = {}
  for (const d of decks) {
    if (d.players < 3 || d.identifier === 'other') continue
    await sleep(1200)
    const mu = find(embedded(await page(`${id}/decks/${d.identifier}/matchups`)), '/matchups?')
    if (mu) matchups[d.identifier] = mu.decks
  }
  const out = { tournament, decks, matchups, cut: await cutOf(id) }
  if (file) writeFileSync(file, JSON.stringify(out))
  return out
}

/**
 * Real Day 1 structure of an event from its standings: rounds = most rounds played by anyone
 * left out of Day 2; cut = one more than the best score left out by at least 3 players (a
 * single 6-2-0 that did not show up for Day 2 does not move the cut).
 */
async function cutOf(id) {
  await sleep(1200)
  const rows = find(embedded(await page(`${id}/standings`)), '/standings?') ?? []
  const out = rows.filter((r) => !r.day2 && !r.dqed)
  const rounds = Math.max(...out.map((r) => r.wins + r.losses + r.ties))
  const by = new Map()
  for (const r of out) if (r.wins + r.losses + r.ties === rounds) by.set(r.points, (by.get(r.points) ?? 0) + 1)
  const best = Math.max(...[...by].filter(([, n]) => n >= 3).map(([p]) => p))
  return { rounds, cut: best + 1 }
}
const MONTHS = { January: 1, February: 2, March: 3, April: 4, May: 5, June: 6, July: 7, August: 8, September: 9, October: 10, November: 11, December: 12 }
/** "October 31–November 1, 2026" → "2026-11-01" (last day). */
function isoEnd(date) {
  const m = date.match(/(?:([A-Z][a-z]+)\s+)?(\d{1,2}),\s*(\d{4})$/)
  const month = m[1] ?? date.match(/^([A-Z][a-z]+)/)[1]
  return `${m[3]}-${String(MONTHS[month]).padStart(2, '0')}-${m[2].padStart(2, '0')}`
}

const events = []
const decks = new Map()
const mu = { ALL: {} }
const add = (scope, a, b, w, t, l) => {
  const m = (mu[scope] ??= {})
  const k = `${a}|${b}`
  const v = (m[k] ??= [0, 0, 0])
  v[0] += w
  v[1] += t
  v[2] += l
}
for (const [id, format] of Object.entries(EVENTS)) {
  const ev = await event(id)
  const t = ev.tournament
  let day2 = 0
  for (const d of ev.decks) {
    day2 += d.day2s
    const x = decks.get(d.identifier) ?? { id: d.identifier, name: d.name, icons: String(d.icons).split(' ').filter(Boolean).slice(0, 2), ev: {} }
    x.ev[id] = [d.players, d.day2s, d.wins, d.losses, d.ties]
    decks.set(d.identifier, x)
  }
  events.push({ id, name: `${t.type === 'regional' ? 'Regional' : t.type === 'international' ? 'Internacional' : t.type === 'special' ? 'Special Event' : t.type} ${t.city}`, date: t.date, end: isoEnd(t.date), format, players: ev.decks.reduce((a, d) => a + d.players, 0), day2, rounds: ev.cut.rounds, cut: ev.cut.cut })
  // Each fetched page gives one side; the other side is filled in for decks without a page.
  for (const [a, rows] of Object.entries(ev.matchups))
    for (const r of rows) {
      for (const scope of ['ALL', format]) add(scope, a, r.id, r.wins, r.ties, r.losses)
      if (!ev.matchups[r.id]) for (const scope of ['ALL', format]) add(scope, r.id, a, r.losses, r.ties, r.wins)
    }
  console.log(id, t.city, ev.decks.length, 'mazos')
}

// Only the whole season and the current format are used by the app.
for (const k of Object.keys(mu)) if (k !== 'ALL' && k !== 'DRI') delete mu[k]
writeFileSync(
  new URL('../src/data/pokemon/birmingham-meta.json', import.meta.url),
  JSON.stringify({ source: 'labs.limitlesstcg.com', updated: new Date().toISOString().slice(0, 10), formats: FORMATS, current: 'DRI', events, decks: [...decks.values()], mu }),
)
console.log('✔ src/data/pokemon/birmingham-meta.json')
