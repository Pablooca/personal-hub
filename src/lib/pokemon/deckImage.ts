/** A deck as a picture, like the ones Limitless exports: name, icons and the cards in a grid with their count. */
import { C, mono, sans, type Icon } from './runImage.ts'

export interface DeckImageCard {
  name: string
  count: number
  /** Artwork of the card; null draws a placeholder with the name. */
  img: Icon
}
export interface DeckImageSection {
  title: string
  total: number
  cards: DeckImageCard[]
}
export interface DeckImageHeader {
  name: string
  subtitle: string
  icons: string[]
}

const W = 1080
const PAD = 40
const GAP = 14
const COLS = 6
const CW = (W - 2 * PAD - GAP * (COLS - 1)) / COLS
const CH = (CW * 88) / 63
const HEAD = 190
const SECTION = 56

export function drawDeck(canvas: HTMLCanvasElement, head: DeckImageHeader, sections: readonly DeckImageSection[], icons: ReadonlyMap<string, Icon>): void {
  const rows = sections.map((s) => Math.ceil(s.cards.length / COLS))
  canvas.width = W
  canvas.height = HEAD + sections.length * SECTION + rows.reduce((a, r) => a + r * (CH + GAP), 0) + PAD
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
  }
  const fit = (img: NonNullable<Icon>, x: number, cy: number, size: number) => {
    const k = Math.min(size / img.naturalWidth, size / img.naturalHeight)
    const [w, h] = [img.naturalWidth * k, img.naturalHeight * k]
    c.drawImage(img, x + (size - w) / 2, cy - h / 2, w, h)
  }

  // ------------------------------------------------------------------ header
  const SIZE = 110
  let x = PAD - 8
  head.icons.slice(0, 2).forEach((slug, i) => {
    const img = icons.get(slug)
    const left = x + i * SIZE * 0.8
    if (img) fit(img, left, 84, SIZE)
    else {
      c.fillStyle = C.line
      c.beginPath()
      c.arc(left + SIZE / 2, 84, SIZE * 0.36, 0, Math.PI * 2)
      c.fill()
    }
  })
  x += head.icons.length ? SIZE + (Math.min(head.icons.length, 2) - 1) * SIZE * 0.8 + 16 : 8
  text(head.name, x, 70, sans(46, 700), C.fg, 'left', W - PAD - x)
  text(head.subtitle, x, 122, sans(25), C.muted, 'left', W - PAD - x)

  // ------------------------------------------------------------------ cards
  let y = HEAD
  sections.forEach((s) => {
    text(`${s.title.toUpperCase()} · ${s.total}`, PAD, y + 26, sans(22, 700), C.muted)
    y += SECTION
    s.cards.forEach((card, i) => {
      const cx = PAD + (i % COLS) * (CW + GAP)
      const cy = y + Math.floor(i / COLS) * (CH + GAP)
      c.save()
      c.beginPath()
      c.roundRect(cx, cy, CW, CH, 10)
      c.clip()
      if (card.img) c.drawImage(card.img, cx, cy, CW, CH)
      else {
        c.fillStyle = C.surface
        c.fillRect(cx, cy, CW, CH)
        c.strokeStyle = C.line
        c.lineWidth = 3
        c.strokeRect(cx, cy, CW, CH)
        // Name wrapped in up to four lines.
        c.font = sans(20, 600)
        const lines: string[] = []
        let line = ''
        for (const w of card.name.split(' ')) {
          if (line && c.measureText(`${line} ${w}`).width > CW - 24) {
            lines.push(line)
            line = w
          } else line = line ? `${line} ${w}` : w
        }
        lines.push(line)
        lines.slice(0, 4).forEach((l, j, all) => text(l, cx + CW / 2, cy + CH / 2 + (j - (all.length - 1) / 2) * 26, sans(20, 600), C.fg, 'center', CW - 16))
      }
      c.restore()
      // Count badge, bottom right.
      const label = `×${card.count}`
      c.font = mono(26, 700)
      const bw = c.measureText(label).width + 22
      c.fillStyle = 'rgba(10,13,18,0.92)'
      c.strokeStyle = C.accent
      c.lineWidth = 2
      c.beginPath()
      c.roundRect(cx + CW - bw - 8, cy + CH - 44, bw, 36, 18)
      c.fill()
      c.stroke()
      text(label, cx + CW - bw / 2 - 8, cy + CH - 25, mono(26, 700), C.fg, 'center')
    })
    y += Math.ceil(s.cards.length / COLS) * (CH + GAP)
  })
}
