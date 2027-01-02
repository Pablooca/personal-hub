/**
 * One small interface over two engines, without adding dependencies to the project:
 *   webkit   → WebKitWebDriver (package webkit2gtk-driver in Linux), spoken to over plain HTTP.
 *   chromium → Playwright, if it is installed in the machine (npm i --no-save playwright).
 * Elements are found in the page by what the user sees; clicks and keys are the browser's own.
 */
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

/** Several copies of the project can run these at the same time: E2E_SLOT=1, 2… gives each its own ports. */
export const SLOT = Number(process.env.E2E_SLOT ?? 0)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Runs in the page. `s`: css, text / label / ph (exact, or a regex written /…/), in (css of the container; the last one), nth. */
function locate(s) {
  const test = (want, got) => want === undefined || (/^\/.*\/$/.test(want) ? new RegExp(want.slice(1, -1), 'i').test(got) : got === want)
  const clean = (t) => (t ?? '').replace(/\s+/g, ' ').trim()
  const roots = s.in ? [...document.querySelectorAll(s.in)].slice(-1) : [document]
  const label = (e) => clean(e.getAttribute('aria-label') || [...(e.labels ?? [])].map((l) => l.textContent).join(' '))
  const found = roots
    .flatMap((r) => [...r.querySelectorAll(s.css ?? '*')])
    .filter((e) => e.type === 'file' || e.getClientRects().length)
    .filter((e) => test(s.text, clean(e.textContent)) && test(s.label, label(e)) && test(s.ph, e.placeholder ?? ''))
  // The innermost one when looking by text alone.
  const hits = s.css ? found : found.filter((e) => !found.some((o) => o !== e && e.contains(o)))
  document.querySelectorAll('[data-e2e]').forEach((e) => e.removeAttribute('data-e2e'))
  const hit = hits[s.nth ?? 0]
  hit?.setAttribute('data-e2e', '')
  return hits.length
}

function wrap(raw) {
  const js = (fn, ...args) => raw.js(`return (${fn}).apply(null, arguments)`, args)
  const count = (s) => js(locate, s)
  const until = async (what, check, ms = 6000) => {
    const end = Date.now() + ms
    for (;;) {
      const v = await check()
      if (v) return v
      if (Date.now() > end) throw new Error(`no ha ocurrido: ${what}`)
      await sleep(60)
    }
  }
  const find = (s) => until(JSON.stringify(s), () => count(s))
  const on = async (s, fn, ...args) => (await find(s), js(`(...a) => (${fn})(document.querySelector('[data-e2e]'), ...a)`, ...args))
  return {
    ...raw, js, count, until, find, on, sleep,
    async click(s) {
      await find(s)
      await js(() => document.querySelector('[data-e2e]').scrollIntoView({ block: 'center' }))
      await raw.click()
    },
    async fill(s, text) {
      await find(s)
      await js(() => document.querySelector('[data-e2e]').scrollIntoView({ block: 'center' }))
      await raw.fill(text)
    },
    /** As choosing it in the list: React listens to the native event. */
    select: (s, value) =>
      on(s, (e, v) => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(e, v)
        e.dispatchEvent(new Event('change', { bubbles: true }))
      }, value),
    upload: (s, name, type, text) =>
      on(s, (e, n, t, c) => {
        const dt = new DataTransfer()
        dt.items.add(new File([c], n, { type: t }))
        e.files = dt.files
        e.dispatchEvent(new Event('change', { bubbles: true }))
      }, name, type, text),
  }
}

async function webkit({ width, height }) {
  const port = 4460 + SLOT
  const display = process.env.DISPLAY ? null : spawn('Xvfb', [`:${77 + SLOT}`, '-screen', '0', '1600x1100x24'], { stdio: 'ignore' })
  const env = { ...process.env, DISPLAY: process.env.DISPLAY ?? `:${77 + SLOT}`, GDK_BACKEND: 'x11', LIBGL_ALWAYS_SOFTWARE: '1', WEBKIT_DISABLE_DMABUF_RENDERER: '1', ...(process.getuid?.() === 0 ? { WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1' } : {}) }
  if (display) await sleep(800)
  const driver = spawn('WebKitWebDriver', [`--port=${port}`], { stdio: 'ignore', env })
  const stop = () => (driver.kill(), display?.kill())
  const call = async (method, path, body) => {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, { method, body: body && JSON.stringify(body) })
    const { value } = await res.json()
    if (!res.ok) throw new Error(`${value.error}: ${value.message}`)
    return value
  }
  try {
    for (let i = 0; ; i++) {
      try { await call('GET', '/status'); break } catch (e) { if (i > 40) throw e; await sleep(150) }
    }
    const { sessionId, capabilities } = await call('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'MiniBrowser', 'webkitgtk:browserOptions': { binary: process.env.MINIBROWSER ?? '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } })
    const s = `/session/${sessionId}`
    await call('POST', `${s}/window/rect`, { width: Math.max(width + 40, 600), height: height + 120 })
    const js = (script, args = []) => call('POST', `${s}/execute/sync`, { script, args })
    const element = async () => Object.values(await call('POST', `${s}/element`, { using: 'css selector', value: '[data-e2e]' }))[0]
    const keys = (text) => call('POST', `${s}/actions`, { actions: [{ type: 'key', id: 'k', actions: [...text].flatMap((value) => [{ type: 'keyDown', value }, { type: 'keyUp', value }]) }] })
    return wrap({
      name: `WebKitGTK ${capabilities.browserVersion}`,
      js,
      async goto(url) {
        // The window can't be as narrow as a phone because of its toolbar: a frame of that exact size can.
        const frame = new URL('/frame', url)
        frame.search = new URLSearchParams({ url, width, height })
        await call('POST', `${s}/url`, { url: String(frame) })
        await call('POST', `${s}/frame`, { id: 0 })
      },
      click: async () => call('POST', `${s}/element/${await element()}/click`, {}),
      async fill(text) {
        const id = await element()
        await call('POST', `${s}/element/${id}/clear`, {})
        if (text) await call('POST', `${s}/element/${id}/value`, { text })
      },
      escape: () => keys('\uE00C'),
      back: () => js('history.back()'),
      async shot() {
        await call('POST', `${s}/frame`, { id: null })
        const png = Buffer.from(await call('GET', `${s}/screenshot`), 'base64')
        await call('POST', `${s}/frame`, { id: 0 })
        return png
      },
      close: async () => (await call('DELETE', s).catch(() => {}), stop()),
    })
  } catch (e) {
    stop()
    throw e
  }
}

async function chromium({ width, height }) {
  const { chromium: engine } = createRequire(import.meta.url)('playwright')
  const browser = await engine.launch()
  const phone = width < 640
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: phone, hasTouch: phone, colorScheme: 'light' })
  const page = await ctx.newPage()
  // Leaving with something half-written asks; the tests do leave.
  page.on('dialog', (d) => d.accept())
  const at = () => page.locator('[data-e2e]')
  return wrap({
    name: `Chromium ${browser.version()}`,
    js: (script, args = []) => page.evaluate(([code, a]) => new Function(code).apply(null, a), [script, args]),
    /** A dialog that closes as we leave takes its entry off the history, and that cancels the visit: once more. */
    goto: (url) => page.goto(url).catch((e) => (/ERR_ABORTED/.test(e.message) ? sleep(200).then(() => page.goto(url)) : Promise.reject(e))),
    click: () => (phone ? at().tap({ timeout: 5000 }) : at().click({ timeout: 5000 })),
    fill: (text) => at().fill(text, { timeout: 5000 }),
    escape: () => page.keyboard.press('Escape'),
    /** The browser's own button: history.back() from the page, which is what it does inside one document. */
    back: () => page.evaluate(() => history.back()),
    shot: () => page.screenshot(),
    close: () => browser.close(),
  })
}

export const open = (engine, size) => ({ webkit, chromium })[engine](size)
