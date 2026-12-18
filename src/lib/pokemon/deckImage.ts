/**
 * A deck as a picture, like the ones Limitless exports: every card in one 16:9 grid (Pokémon, then trainers,
 * then energy), on a dark patterned background, with its count in a red hexagon.
 */
import { sans, type Icon } from './runImage.ts'

export interface DeckImageCard {
  name: string
  count: number
  /** Artwork of the card; null draws a placeholder with the name. */
  img: Icon
}

const W = 1920
const H = 1080
const PAD_X = 100
const PAD_Y = 140
const GAP = 15
const RATIO = 88 / 63
const RED = '#c21a3a'

/** Columns and card width that fill the picture best for `n` cards. */
export function deckGrid(n: number): { cols: number; rows: number; cw: number } {
  let best = { cols: 1, rows: Math.max(1, n), cw: 0 }
  for (let cols = 1; cols <= Math.max(1, n); cols++) {
    const rows = Math.ceil(n / cols)
    const byWidth = (W - 2 * PAD_X - GAP * (cols - 1)) / cols
    const byHeight = (H - 2 * PAD_Y - GAP * (rows - 1)) / rows / RATIO
    const cw = Math.min(byWidth, byHeight)
    if (cw > best.cw + 0.01) best = { cols, rows, cw }
  }
  return best
}

export function drawDeck(canvas: HTMLCanvasElement, cards: readonly DeckImageCard[]): void {
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  c.textBaseline = 'middle'
  c.textAlign = 'center'

  // Background: dark, with a diamond pattern.
  c.fillStyle = '#191a1c'
  c.fillRect(0, 0, W, H)
  c.fillStyle = '#212225'
  // A checkerboard turned 45°.
  const S = 16
  const reach = Math.ceil(Math.hypot(W, H) / 2 / S) + 1
  c.save()
  c.translate(W / 2, H / 2)
  c.rotate(Math.PI / 4)
  for (let i = -reach; i < reach; i++) for (let j = -reach; j < reach; j++) if ((i + j) % 2 === 0) c.fillRect(i * S, j * S, S, S)
  c.restore()

  const { cols, rows, cw } = deckGrid(cards.length)
  const ch = cw * RATIO
  // Rows start on the left, the whole grid is centred.
  const x0 = (W - (cols * cw + (cols - 1) * GAP)) / 2
  const y0 = (H - (rows * ch + (rows - 1) * GAP)) / 2
  const frame = Math.max(3, cw * 0.035)
  const r = cw * 0.06

  cards.forEach((card, i) => {
    const x = x0 + (i % cols) * (cw + GAP)
    const y = y0 + Math.floor(i / cols) * (ch + GAP)
    // Light grey frame, as Limitless draws it.
    c.fillStyle = '#c9cbcf'
    c.beginPath()
    c.roundRect(x, y, cw, ch, r)
    c.fill()
    const [ix, iy, iw, ih] = [x + frame, y + frame, cw - 2 * frame, ch - 2 * frame]
    c.save()
    c.beginPath()
    c.roundRect(ix, iy, iw, ih, Math.max(2, r - frame))
    c.clip()
    if (card.img) c.drawImage(card.img, ix, iy, iw, ih)
    else {
      c.fillStyle = '#2a2c30'
      c.fillRect(ix, iy, iw, ih)
      // Name wrapped in up to four lines.
      const size = Math.round(cw * 0.12)
      c.font = sans(size, 600)
      const lines: string[] = []
      let line = ''
      for (const w of card.name.split(' ')) {
        if (line && c.measureText(`${line} ${w}`).width > iw - 16) {
          lines.push(line)
          line = w
        } else line = line ? `${line} ${w}` : w
      }
      lines.push(line)
      c.fillStyle = '#e5e7eb'
      lines.slice(0, 4).forEach((l, j, all) => c.fillText(l, x + cw / 2, y + ch * 0.4 + (j - (all.length - 1) / 2) * size * 1.25, iw - 12))
    }
    c.restore()

    // Count: red hexagon (point up) low in the card.
    const hx = x + cw / 2
    const hy = y + ch * 0.77
    const hr = cw * 0.17
    c.beginPath()
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 3
      const px = hx + hr * Math.cos(a)
      const py = hy + hr * Math.sin(a)
      if (k) c.lineTo(px, py)
      else c.moveTo(px, py)
    }
    c.closePath()
    c.shadowColor = 'rgba(0,0,0,0.45)'
    c.shadowBlur = hr * 0.35
    c.fillStyle = RED
    c.fill()
    c.shadowColor = 'transparent'
    c.lineWidth = Math.max(1.5, hr * 0.07)
    c.strokeStyle = '#8f0f27'
    c.stroke()
    c.fillStyle = '#ffffff'
    c.font = sans(Math.round(hr * 1.05), 800)
    c.fillText(String(card.count), hx, hy + hr * 0.05)
  })
}
