/**
 * Serves the production build under /personal-hub/ next to a fake Supabase, on the same origin.
 * The page's CSP only allows that origin, so a test can't reach the real project even by mistake.
 * iPhone margins: WebKitGTK has no notch to emulate, so env(safe-area-inset-*) and "coarse pointer"
 * are replaced in the CSS and JS as they are served.
 */
import { createServer } from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'

export const BASE = '/personal-hub/'
export const INSETS = { top: 47, bottom: 34, left: 0, right: 0 }
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json' }
const CSP = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self'"

const LOTE2 = ['project_checklists', 'user_settings']
export const USER = { id: '11111111-1111-4111-8111-111111111111', email: 'e2e@example.invalid', aud: 'authenticated', role: 'authenticated' }
/** What supabase-js would have stored after signing in. */
export function session() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const exp = Math.floor(Date.now() / 1000) + 36_000
  return JSON.stringify({ access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USER.id, exp, role: 'authenticated' })}.x`, refresh_token: 'r', expires_at: exp, expires_in: 36_000, token_type: 'bearer', user: USER })
}

export function startServer(dist, port) {
  const api = {
    db: {},
    /** ok · 503 · offline (the connection is cut) · refuse (broken constraint) */
    mode: 'ok',
    /** The Lote 2 migration has run. Without it, the database answers as PostgREST does for what doesn't exist. */
    migrated: true,
    /** Writes that arrived, whatever the answer. */
    writes: [],
  }
  const simulate = (text) =>
    text
      .replace(/env\(\s*safe-area-inset-(top|bottom|left|right)\s*(?:,[^()]*)?\)/g, (_, side) => `${INSETS[side]}px`)
      .replace(/\(\s*pointer:\s*coarse\s*\)/g, '(max-width:640px)')

  const rest = (req, res, url, body) => {
    const reply = (status, data) => res.writeHead(status, { 'content-type': 'application/json' }).end(data === undefined ? '' : JSON.stringify(data))
    const table = url.pathname.split('/').pop()
    const rows = (api.db[table] ??= [])
    const write = !['GET', 'HEAD'].includes(req.method)
    if (write) api.writes.push(`${req.method} ${table}`)
    if (api.mode === 'offline') return req.socket.destroy()
    if (api.mode === '503') return res.writeHead(503, { 'content-type': 'text/plain' }).end('Service Unavailable')
    if (api.mode === 'refuse' && write) return reply(400, { code: '23514', message: 'violates check constraint' })
    if (!api.migrated) {
      if (LOTE2.includes(table)) return reply(404, { code: 'PGRST205', message: `Could not find the table 'public.${table}' in the schema cache` })
      if (write && table === 'projects' && body.includes('"roadmap_id"')) return reply(400, { code: 'PGRST204', message: "Could not find the 'roadmap_id' column of 'projects' in the schema cache" })
    }
    const one = (req.headers.accept ?? '').includes('vnd.pgrst.object')
    const matches = (r) => [...url.searchParams].every(([k, v]) => (v.startsWith('eq.') ? String(r[k]) === v.slice(3) : v.startsWith('in.(') ? v.slice(4, -1).replaceAll('"', '').split(',').includes(String(r[k])) : true))
    if (!write) {
      const from = Number(url.searchParams.get('offset') ?? 0)
      const found = rows.filter(matches).slice(from, from + Number(url.searchParams.get('limit') ?? 1000))
      return reply(200, one ? (found[0] ?? null) : found)
    }
    if (req.method === 'DELETE') {
      api.db[table] = rows.filter((r) => !matches(r))
      return reply(204)
    }
    const data = JSON.parse(body || 'null')
    if (req.method === 'PATCH') {
      const hit = rows.filter(matches)
      hit.forEach((r) => Object.assign(r, data))
      if (one && !hit.length) return reply(406, { code: 'PGRST116', message: 'no rows' })
      return reply(200, one ? hit[0] : hit)
    }
    const list = [data].flat()
    const upsert = (req.headers.prefer ?? '').includes('merge-duplicates')
    for (const r of list) {
      const old = rows.find((x) => x.id === r.id)
      if (old && !upsert) return reply(409, { code: '23505', message: `duplicate key value violates unique constraint "${table}_pkey"` })
      if (old) Object.assign(old, r)
      else rows.push(r)
    }
    return reply(201, one ? list[0] : list)
  }

  const server = createServer((req, res) => {
    let body = ''
    req.on('data', (d) => (body += d))
    req.on('end', () => {
      const url = new URL(req.url, 'http://localhost')
      if (url.pathname.startsWith('/rest/v1/')) return rest(req, res, url, body)
      if (url.pathname.startsWith('/auth/v1/')) return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(USER))
      if (url.pathname === '/frame') {
        const { url: src, width, height } = Object.fromEntries(url.searchParams)
        return res.writeHead(200, { 'content-type': TYPES['.html'], 'content-security-policy': CSP }).end(`<!doctype html><style>*{margin:0;border:0}</style><iframe src="${encodeURI(src)}" width="${+width}" height="${+height}"></iframe>`)
      }
      if (!url.pathname.startsWith(BASE)) return res.writeHead(404).end()
      const path = join(dist, normalize(url.pathname.slice(BASE.length) || 'index.html'))
      if (!path.startsWith(dist) || !existsSync(path)) return res.writeHead(404).end()
      const type = TYPES[extname(path)] ?? 'application/octet-stream'
      const text = /html|javascript|css/.test(type)
      res.writeHead(200, { 'content-type': type, 'content-security-policy': CSP, 'cache-control': 'no-store' })
      res.end(text ? simulate(readFileSync(path, 'utf8')) : readFileSync(path))
    })
  })
  server.on('upgrade', (_, socket) => socket.destroy()) // realtime
  return new Promise((ok, fail) => server.on('error', fail).listen(port, '127.0.0.1', () => ok({ api, close: () => (server.closeAllConnections(), server.close()) })))
}
