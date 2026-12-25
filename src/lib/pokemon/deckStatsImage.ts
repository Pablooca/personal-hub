/**
 * The results of one deck as a picture to hand to a testing partner: total record, when it wins (turn and die)
 * and how it fares against each archetype, readable at a glance.
 */
import { C, mono, sans, type Icon } from './runImage.ts'
import { emptyTally, extremes, played, recordText, rivalKey, tally, winRate, addResult, type Match, type Tally } from './stats.ts'

/** Fewer matches than this are not a reliable read: shown dimmed. */
export const MIN_SAMPLE = 3

export interface DeckStatsRival {
  key: string
  name: string
  icons: string[]
  record: Tally
}
export interface DeckStatsData {
  title: string
  subtitle: string
  icons: string[]
  /** What changed in this version of the list; '' to leave it out. */
  changes: string
  total: Tally
  /** Game by game, when going first / second. */
  first: Tally
  second: Tally
  /** Match by match, by the die roll. */
  diceWon: Tally
  diceLost: Tally
  rivals: DeckStatsRival[]
  /** Matches against a deck that was not identified. */
  unknown: Tally
}

/** Aggregates the matches of one deck. `rival` gives the name and icons to show for a match. */
export function deckStatsOf(ms: Match[], rival: (r: Match['r']) => { name: string; icons: string[] }): Pick<DeckStatsData, 'total' | 'first' | 'second' | 'diceWon' | 'diceLost' | 'rivals' | 'unknown'> {
  const first = emptyTally()
  const second = emptyTally()
  const rivals = new Map<string, DeckStatsRival>()
  const unknown = emptyTally()
  for (const m of ms) {
    for (const g of m.r.games) if (g.first !== null && g.first !== undefined) addResult(g.first ? first : second, g.result)
    const key = rivalKey(m.r)
    if (!key) {
      addResult(unknown, m.r.result)
      continue
    }
    if (!rivals.has(key)) rivals.set(key, { key, ...rival(m.r), record: emptyTally() })
    addResult(rivals.get(key)!.record, m.r.result)
  }
  const known = ms.filter((m) => m.r.won_dice !== null)
  return {
    total: tally(ms),
    first,
    second,
    diceWon: tally(known.filter((m) => m.r.won_dice)),
    diceLost: tally(known.filter((m) => !m.r.won_dice)),
    rivals: [...rivals.values()].sort((a, b) => played(b.record) - played(a.record) || a.name.localeCompare(b.name)),
    unknown,
  }
}

const W = 1080
const PAD = 48
const HEAD = 200
const SECTION = 58
const BOX = 134
const ROW = 76
const MAX_ROWS = 20
const LINE = 42

const pct = (t: Tally) => (played(t) ? `${Math.round(winRate(t)!)} %` : '—')
/** Green above 50 %, red below, amber on the line, grey with no matches. */
const tone = (t: Tally) => {
  const r = winRate(t)
  return r === null ? C.muted : r > 50 ? C.green : r < 50 ? C.red : C.amber
}

/** Lines of the bottom block: best and worst matchups, with enough matches to mean something. */
function highlights(d: DeckStatsData) {
  const { good, bad } = extremes(d.rivals, MIN_SAMPLE)
  return { good: good.slice(0, 3), bad: bad.slice(0, 3) }
}

export function drawDeckStats(canvas: HTMLCanvasElement, d: DeckStatsData, icons: ReadonlyMap<string, Icon>): void {
  const shown = d.rivals.slice(0, MAX_ROWS)
  const { good, bad } = highlights(d)
  const lines = Math.max(good.length, bad.length, 1)
  const extra = (d.rivals.length > shown.length ? 1 : 0) + (played(d.unknown) ? 1 : 0)
  const height =
    HEAD + (SECTION + BOX + 28) + (SECTION + Math.max(1, shown.length) * ROW + 4 + extra * 44 + 24) + (SECTION + lines * LINE + 24) + (d.changes ? SECTION + 2 * 34 + 20 : 0) + PAD + 30

  canvas.width = W
  canvas.height = height
  const c = canvas.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  c.textBaseline = 'middle'
  c.fillStyle = C.bg
  c.fillRect(0, 0, W, height)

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
  const panel = (x: number, y: number, w: number, h: number) => {
    c.fillStyle = C.surface
    c.strokeStyle = C.line
    c.lineWidth = 2
    c.beginPath()
    c.roundRect(x, y, w, h, 20)
    c.fill()
    c.stroke()
  }

  // ------------------------------------------------------------------ header
  const rightW = Math.max(text(recordText(d.total), W - PAD, 82, mono(64, 700), C.fg, 'right'), text(`${pct(d.total)} victorias`, W - PAD, 140, sans(28, 700), tone(d.total), 'right'))
  text(`${played(d.total)} partidas`, W - PAD, 178, sans(24), C.muted, 'right')
  const used = draw(d.icons.slice(0, 2), PAD - 6, 100, 84)
  const tx = PAD + (used ? used + 12 : 0)
  const room = W - PAD - rightW - 32 - tx
  text(d.title, tx, 76, sans(42, 700), C.fg, 'left', room)
  text(d.subtitle, tx, 128, sans(25), C.muted, 'left', room)

  // -------------------------------------------------------------- when it wins
  let y = HEAD
  text('CUÁNDO GANA', PAD, y + 30, sans(21, 700), C.muted)
  y += SECTION
  const gap = 16
  // The die is left out when it was never noted (the quick log doesn't ask for it).
  const dice = played(d.diceWon) + played(d.diceLost) > 0
  const boxes: [string, Tally, string][] = [
    ['Empezando 1.º', d.first, 'partidas'],
    ['Empezando 2.º', d.second, 'partidas'],
    ...(dice
      ? ([
          ['Si gana el dado', d.diceWon, 'enfrentamientos'],
          ['Si pierde el dado', d.diceLost, 'enfrentamientos'],
        ] as [string, Tally, string][])
      : []),
  ]
  const bw = (W - 2 * PAD - (boxes.length - 1) * gap) / boxes.length
  boxes.forEach(([label, t, unit], i) => {
    const x = PAD + i * (bw + gap)
    panel(x, y, bw, BOX)
    text(label, x + bw / 2, y + 28, sans(21, 600), C.muted, 'center', bw - 16)
    text(pct(t), x + bw / 2, y + 72, sans(46, 800), tone(t), 'center')
    text(played(t) ? `${recordText(t)} · ${played(t)} ${unit === 'partidas' ? 'part.' : 'enf.'}` : 'sin datos', x + bw / 2, y + 112, sans(21), C.muted, 'center', bw - 16)
  })
  y += BOX + 28

  // ----------------------------------------------------------- per archetype
  const REC = 575
  const BAR = [600, 150] as const
  const PCT = 850
  const N = 985
  text('CONTRA QUÉ MAZOS', PAD, y + 30, sans(21, 700), C.muted)
  text('RÉCORD', REC, y + 30, sans(21, 700), C.muted, 'right')
  text('VICTORIAS', PCT, y + 30, sans(21, 700), C.muted, 'right')
  text('PARTIDAS', N + 40, y + 30, sans(21, 700), C.muted, 'right')
  y += SECTION
  if (!shown.length) {
    panel(PAD - 16, y - 4, W - 2 * PAD + 32, ROW)
    text('Aún no hay partidas contra mazos identificados', W / 2, y - 4 + ROW / 2, sans(24), C.muted, 'center')
    y += ROW
  } else {
    panel(PAD - 16, y - 4, W - 2 * PAD + 32, shown.length * ROW)
    shown.forEach((r, i) => {
      const cy = y - 4 + ROW / 2
      if (i) {
        c.fillStyle = C.line
        c.fillRect(PAD - 16, y - 5, W - 2 * PAD + 32, 2)
      }
      const n = played(r.record)
      c.globalAlpha = n < MIN_SAMPLE ? 0.45 : 1
      const w = draw(r.icons.slice(0, 2), PAD, cy, 56)
      text(r.name, PAD + w + 14, cy, sans(25, 600), C.fg, 'left', REC - 110 - (PAD + w + 14))
      text(recordText(r.record), REC, cy, mono(24), C.fg, 'right')
      const [bx, bwid] = BAR
      c.fillStyle = C.line
      c.beginPath()
      c.roundRect(bx, cy - 7, bwid, 14, 7)
      c.fill()
      const rate = winRate(r.record) ?? 0
      if (rate > 0) {
        c.fillStyle = tone(r.record)
        c.beginPath()
        c.roundRect(bx, cy - 7, Math.max(14, (bwid * rate) / 100), 14, 7)
        c.fill()
      }
      c.fillStyle = C.fg
      c.fillRect(bx + bwid / 2 - 1, cy - 12, 2, 24)
      text(pct(r.record), PCT, cy, sans(30, 800), tone(r.record), 'right')
      text(String(n), N + 40, cy, mono(24), C.muted, 'right')
      c.globalAlpha = 1
      y += ROW
    })
  }
  y += 4
  if (d.rivals.length > shown.length) {
    const rest = d.rivals.slice(shown.length).reduce((a, r) => a + played(r.record), 0)
    text(`y ${d.rivals.length - shown.length} mazos más (${rest} partidas)`, PAD, y + 22, sans(22), C.muted)
    y += 44
  }
  if (played(d.unknown)) {
    text(`Sin identificar el mazo rival: ${recordText(d.unknown)} (${played(d.unknown)} partidas)`, PAD, y + 22, sans(22), C.muted)
    y += 44
  }
  y += 24

  // ---------------------------------------------------------------- highlights
  const half = (W - 2 * PAD - gap) / 2
  text('MEJORES CRUCES', PAD, y + 30, sans(21, 700), C.green)
  text('PEORES CRUCES', PAD + half + gap, y + 30, sans(21, 700), C.red)
  y += SECTION
  const column = (list: DeckStatsRival[], x: number) => {
    if (!list.length) text(`Ninguno con ${MIN_SAMPLE}+ partidas`, x, y + LINE / 2, sans(23), C.muted)
    list.forEach((r, i) => {
      const cy = y + i * LINE + LINE / 2
      text(pct(r.record), x + 84, cy, sans(25, 800), tone(r.record), 'right')
      text(r.name, x + 100, cy, sans(24, 600), C.fg, 'left', half - 100 - 120)
      text(recordText(r.record), x + half - 16, cy, mono(22), C.muted, 'right')
    })
  }
  column(good, PAD)
  column(bad, PAD + half + gap)
  y += lines * LINE + 24

  // ------------------------------------------------------------------- changes
  if (d.changes) {
    text('CAMBIOS DE ESTA VERSIÓN', PAD, y + 30, sans(21, 700), C.muted)
    y += SECTION
    const words = d.changes.split(' ')
    const rows: string[] = []
    let line = ''
    c.font = sans(24, 500)
    for (const w of words) {
      if (line && c.measureText(`${line} ${w}`).width > W - 2 * PAD) {
        rows.push(line)
        line = w
      } else line = line ? `${line} ${w}` : w
    }
    rows.push(line)
    rows.slice(0, 2).forEach((l, i) => text(rows.length > 2 && i === 1 ? `${l}…` : l, PAD, y + i * 34 + 17, sans(24), C.fg, 'left', W - 2 * PAD))
    y += 2 * 34 + 20
  }

  text(`Atenuado: menos de ${MIN_SAMPLE} partidas, el dato aún no es fiable. La raya marca el 50 %.`, PAD, height - PAD - 8, sans(20), C.muted)
}
