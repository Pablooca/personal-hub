/** The run of a tournament as a picture: round, result, rival deck, who went first and the die roll. */
import type { Tournament, TournamentRound } from '../types'
import { phaseOf, swissPhases } from './phases.ts'
import { roundFormat, scored, shownResult, wasPlayed } from './stats.ts'
import { cutRoundLabel } from './structure.ts'

export interface RunRow {
  /** "R3", "Cuartos"… */
  round: string
  result: ReturnType<typeof shownResult>
  /** Games of a BO3: "2-1". */
  score: string
  deck: string
  icons: string[]
  first: boolean | null
  dice: boolean | null
}
export interface RunSection {
  title: string
  rows: RunRow[]
}

/** Sections of the run in playing order. `deckOf` gives the name and icons of a rival. */
export function runSections(t: Tournament, rounds: readonly TournamentRound[], deckOf: (r: TournamentRound) => { name: string; icons: string[] }): RunSection[] {
  const multi = swissPhases(t).length > 1
  const out: RunSection[] = []
  const sorted = [...rounds].sort((a, b) => Number(a.phase === 'top_cut') - Number(b.phase === 'top_cut') || a.number - b.number)
  for (const r of sorted) {
    const title = r.phase === 'top_cut' ? `Top Cut${t.top_cut_size ? ` · Top ${t.top_cut_size}` : ''}` : multi ? `Fase ${phaseOf(t, r.number).index + 1}` : 'Suizo'
    if (out.at(-1)?.title !== title) out.push({ title, rows: [] })
    const played = wasPlayed(r)
    const shown = shownResult(r)
    const won = (x: 'win' | 'loss') => r.games.filter((g) => g.result === x).length
    const rival = played ? deckOf(r) : { name: shown === 'bye' ? 'Bye' : shown === 'id' ? 'Empate intencionado' : 'Rival no presentado', icons: [] }
    out.at(-1)!.rows.push({
      round: r.phase === 'top_cut' ? cutRoundLabel(t.top_cut_size, r.number) : `R${r.number}`,
      result: shown,
      score: played && roundFormat(t, r) === 'bo3' && r.games.length ? `${won('win')}-${won('loss')}` : '',
      deck: rival.name,
      icons: rival.icons,
      first: played ? r.went_first : null,
      dice: played ? r.won_dice : null,
    })
  }
  return out
}

/** Record of the top cut: "2-1"; empty when it was not played. */
export function cutRecord(rounds: readonly TournamentRound[]): string {
  const cut = rounds.filter((r) => r.phase === 'top_cut')
  const w = cut.filter((r) => scored(r.result) === 'win').length
  return cut.length ? `${w}-${cut.length - w}` : ''
}

export interface RunHeader {
  title: string
  subtitle: string
  deck: string
  icons: string[]
  record: string
  /** Final result, or the record of the top cut. */
  result: string
  /** Summary at the foot: turn order, dice, Op Win %. */
  stats: { label: string; value: string }[]
}
export type Icon = HTMLImageElement | null

const W = 1080
const PAD = 48
const FOOT = 132
const HEAD = 250
const SECTION = 58
const ROW = 92
const C = { bg: '#0a0d12', surface: '#10151c', line: '#1f2731', fg: '#e5ebf1', muted: '#8794a4', accent: '#38bdf8', green: '#34d399', red: '#fb7185', blue: '#7dd3fc', violet: '#c4b5fd', amber: '#fcd34d' }
const CHIP: Record<RunRow['result'], [short: string, color: string]> = { win: ['V', C.green], loss: ['D', C.red], tie: ['E', C.blue], id: ['ID', C.blue], bye: ['B', C.violet], no_show: ['NS', C.amber] }
const sans = (size: number, weight = 500) => `${weight} ${size}px "Plus Jakarta Sans", system-ui, sans-serif`
const mono = (size: number, weight = 600) => `${weight} ${size}px "JetBrains Mono", ui-monospace, monospace`

/** Draws the picture. `turns`: show who went first and the die (TCG). */
export function drawRun(canvas: HTMLCanvasElement, head: RunHeader, sections: readonly RunSection[], icons: ReadonlyMap<string, Icon>, turns: boolean): void {
  const rows = sections.reduce((a, s) => a + s.rows.length, 0)
  canvas.width = W
  canvas.height = HEAD + sections.length * SECTION + rows * ROW + (head.stats.length ? FOOT : 0) + PAD
  const c = canvas.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  c.textBaseline = 'middle'
  c.fillStyle = C.bg
  c.fillRect(0, 0, canvas.width, canvas.height)

  const text = (s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left', max = Infinity) => {
    c.font = font
    c.fillStyle = color
    c.textAlign = align
    let out = s
    if (c.measureText(out).width > max) {
      while (out && c.measureText(`${out}…`).width > max) out = out.slice(0, -1)
      out = `${out.trimEnd()}…`
    }
    c.fillText(out, x, y)
    return c.measureText(out).width
  }
  /** Icons side by side; returns the width used. Without artwork, a circle with the initial. */
  const draw = (slugs: readonly string[], x: number, cy: number, size: number) => {
    slugs.forEach((slug, i) => {
      const left = x + i * size * 0.86
      const img = icons.get(slug)
      if (img) {
        const k = Math.min(size / img.naturalWidth, size / img.naturalHeight)
        const [w, h] = [img.naturalWidth * k, img.naturalHeight * k]
        c.drawImage(img, left + (size - w) / 2, cy - h / 2, w, h)
      } else {
        c.fillStyle = C.line
        c.beginPath()
        c.arc(left + size / 2, cy, size * 0.36, 0, Math.PI * 2)
        c.fill()
        text(slug === 'substitute' ? '?' : slug.slice(0, 2).toUpperCase(), left + size / 2, cy + 1, sans(size * 0.3, 700), C.muted, 'center')
      }
    })
    return slugs.length ? size + (slugs.length - 1) * size * 0.86 : 0
  }

  // ------------------------------------------------------------------ header
  const recordW = Math.max(text(head.record, W - PAD, 82, mono(64, 700), C.fg, 'right'), text(head.result, W - PAD, 140, sans(26, 600), C.accent, 'right', 420))
  const room = W - 2 * PAD - recordW - 32
  text(head.title, PAD, 76, sans(42, 700), C.fg, 'left', room)
  text(head.subtitle, PAD, 128, sans(25), C.muted, 'left', room)
  const used = draw(head.icons, PAD - 6, 198, 76)
  text(head.deck, PAD + (used ? used + 10 : 0), 198, sans(30, 600), C.fg, 'left', W - 2 * PAD - used - 10)

  // ------------------------------------------------------------------ rounds
  const TURN = W - PAD - 244
  const DICE = W - PAD - 84
  let y = HEAD
  for (const s of sections) {
    text(s.title.toUpperCase(), PAD, y + 30, sans(21, 700), C.muted)
    if (turns) {
      text('SALIDA', TURN, y + 30, sans(21, 700), C.muted, 'center')
      text('DADO', DICE, y + 30, sans(21, 700), C.muted, 'center')
    }
    y += SECTION
    c.fillStyle = C.surface
    c.strokeStyle = C.line
    c.lineWidth = 2
    c.beginPath()
    c.roundRect(PAD - 16, y - 4, W - 2 * PAD + 32, s.rows.length * ROW, 20)
    c.fill()
    c.stroke()
    s.rows.forEach((r, i) => {
      const cy = y - 4 + ROW / 2
      if (i) {
        c.fillStyle = C.line
        c.fillRect(PAD - 16, y - 5, W - 2 * PAD + 32, 2)
      }
      // Bracket rounds have long names ("Semifinal"): smaller, in the same column.
      const long = r.round.length > 3
      text(r.round, PAD + 4, cy, long ? sans(21, 600) : mono(27), long ? C.fg : C.muted, 'left', 108)
      const [short, color] = CHIP[r.result]
      const x = PAD + 120
      c.fillStyle = `${color}26`
      c.strokeStyle = `${color}66`
      c.beginPath()
      c.roundRect(x, cy - 28, 56, 56, 14)
      c.fill()
      c.stroke()
      text(short, x + 28, cy + 1, sans(short.length > 1 ? 23 : 28, 700), color, 'center')
      if (r.score) text(r.score, x + 72, cy, mono(24), C.muted)
      const left = x + (sections.some((q) => q.rows.some((z) => z.score)) ? 136 : 76)
      const w = draw(r.icons, left, cy, r.icons.length > 2 ? 68 : 76)
      const name = left + w + (w ? 12 : 0)
      const dim = r.result === 'bye' || r.result === 'id' || r.result === 'no_show' || !r.icons.length
      text(r.deck, name, cy, sans(28, 600), dim ? C.muted : C.fg, 'left', (turns ? TURN - 56 : W - PAD) - name)
      if (turns) {
        text(r.first === null ? '—' : r.first ? '1.º' : '2.º', TURN, cy, r.first === null ? sans(26) : sans(28, 700), r.first === null ? C.muted : C.fg, 'center')
        text(r.dice === null ? '—' : r.dice ? 'Ganado' : 'Perdido', DICE, cy, sans(26, 600), r.dice === null ? C.muted : r.dice ? C.green : C.red, 'center')
      }
      y += ROW
    })
  }

  // ------------------------------------------------------------------ summary
  const col = (W - 2 * PAD + 32) / Math.max(1, head.stats.length)
  head.stats.forEach((s, i) => {
    const x = PAD - 16 + col * (i + 0.5)
    text(s.value, x, y + 56, mono(36, 700), C.fg, 'center', col - 12)
    text(s.label, x, y + 100, sans(23), C.muted, 'center', col - 12)
  })
}

/** Artwork that browsers let us draw and export (PokeAPI through jsDelivr sends CORS headers). */
const ART = 'https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon'
function load(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const timer = setTimeout(() => reject(new Error('timeout')), 10_000)
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      clearTimeout(timer)
      resolve(img)
    }
    img.onerror = () => {
      clearTimeout(timer)
      reject(new Error('image'))
    }
    img.src = src
  })
}
export async function loadIcons(slugs: Iterable<string>): Promise<Map<string, Icon>> {
  const ids = JSON.parse((await import('../../data/pokemon/dex-ids.json?raw')).default) as Record<string, number>
  const one = async (slug: string): Promise<[string, Icon]> => {
    const id = ids[slug]
    if (!id) return [slug, null]
    return [slug, await load(`${ART}/other/official-artwork/${id}.png`).catch(() => load(`${ART}/${id}.png`)).catch(() => null)]
  }
  return new Map(await Promise.all([...new Set(slugs)].map(one)))
}
/** The app fonts must be ready before drawing: a canvas does not wait for them. */
export const loadFonts = () => Promise.allSettled([sans(28, 500), sans(28, 600), sans(28, 700), mono(28, 600)].map((f) => document.fonts.load(f)))
