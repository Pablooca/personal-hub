/**
 * PokeAPI id of every species slug → src/data/pokemon/dex-ids.json. Its artwork can be drawn in an
 * exported image (the usual sprite servers do not send CORS headers). Run after build-pokemon-data.mjs.
 */
import { readFileSync, writeFileSync } from 'node:fs'

const OUT = new URL('../src/data/pokemon/', import.meta.url)
const species = JSON.parse(readFileSync(new URL('species.json', OUT), 'utf8'))
const res = await fetch('https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon.csv')
if (!res.ok) throw new Error(`PokeAPI: ${res.status}`)
const rows = (await res.text()).trim().split('\n').slice(1).map((l) => l.split(','))
const ids = new Map(rows.map((r) => [r[1], Number(r[0])]))
/** Default formes also by their shorter names: "zygarde" → zygarde-50. */
const base = new Map()
for (const r of rows) {
  if (r[7] !== '1') continue
  const parts = r[1].split('-')
  for (let i = parts.length; i > 0; i--) if (!base.has(parts.slice(0, i).join('-'))) base.set(parts.slice(0, i).join('-'), Number(r[0]))
}
const variants = (s) => [s, `${s}-standard`, `${s}-mask`, `${s}-combat-breed`, `${s}-breed`, s.replace(/-f$/, '-female'), s.replace(/-f-mega$/, '-female-mega'), s.replace(/-m-mega$/, '-male-mega')]

const out = {}
const missing = []
// "tauros-paldea" is an icon of the metagame, not a forme of the species list.
for (const slug of [...species.map((s) => s[1]), 'tauros-paldea']) {
  let id = variants(slug).map((v) => ids.get(v)).find(Boolean)
  for (let parts = slug.split('-'); !id && parts.length; parts = parts.slice(0, -1)) id = base.get(parts.join('-'))
  if (id) out[slug] = id
  else missing.push(slug)
}
writeFileSync(new URL('dex-ids.json', OUT), JSON.stringify(out))
console.log(`${Object.keys(out).length} slugs`, missing.length ? `· sin id: ${missing.join(', ')}` : '')
