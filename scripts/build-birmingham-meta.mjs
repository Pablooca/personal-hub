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
  if (file && existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'))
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
  const out = { tournament, decks, matchups }
  if (file) writeFileSync(file, JSON.stringify(out))
  return out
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
  events.push({ id, name: `${t.type === 'regional' ? 'Regional' : t.type === 'international' ? 'Internacional' : t.type === 'special' ? 'Special Event' : t.type} ${t.city}`, date: t.date, format, players: ev.decks.reduce((a, d) => a + d.players, 0), day2 })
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
