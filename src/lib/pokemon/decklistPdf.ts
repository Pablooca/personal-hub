/** Official Play! Pokémon deck registration sheet as a PDF (jsPDF is loaded only when exporting). */
import type { DeckCard, ParsedDeck } from './deck'

export type Division = 'junior' | 'senior' | 'master'

export interface DecklistInfo {
  player: string
  playerId: string
  /** YYYY-MM-DD */
  birth: string
  division: Division
  event: string
  /** YYYY-MM-DD */
  date: string
  location: string
}

export interface DecklistRow {
  count: number
  name: string
  set: string
  number: string
  reg: string
}

/**
 * Rows per section. Pokémon keep set and number (each print is its own line); Trainers and Energy
 * are merged by name, as the sheet only asks for quantity and name.
 */
export function decklistRows(deck: ParsedDeck, regOf: (c: DeckCard) => string = () => ''): Record<DeckCard['section'], DecklistRow[]> {
  const out: Record<DeckCard['section'], DecklistRow[]> = { pokemon: [], trainer: [], energy: [] }
  for (const c of deck.cards) {
    const list = out[c.section]
    if (c.section === 'pokemon') {
      const same = list.find((r) => r.name === c.name && r.set === c.set && r.number === c.number)
      if (same) same.count += c.count
      else list.push({ count: c.count, name: c.name, set: c.set, number: c.number, reg: regOf(c) })
    } else {
      const same = list.find((r) => r.name === c.name)
      if (same) same.count += c.count
      else list.push({ count: c.count, name: c.name, set: '', number: '', reg: '' })
    }
  }
  return out
}

/** Play! Pokémon age division by birth year for a season year: Juniors ≥ season−11, Seniors season−15…season−12, Masters older. */
export function divisionFor(birth: string, season: number): Division {
  const y = Number(birth.slice(0, 4))
  if (!y) return 'master'
  if (y >= season - 11) return 'junior'
  if (y >= season - 15) return 'senior'
  return 'master'
}

const dmy = (d: string) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '')
/** Helvetica in jsPDF only covers Latin-1: keep accents, swap the rest. */
const latin = (s: string) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/[^\x20-\xff]/g, '')

export async function decklistPdf(deck: ParsedDeck, info: DecklistInfo, regOf?: (c: DeckCard) => string): Promise<Blob> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = 210
  const M = 12
  const IN = W - 2 * M
  const ROW = 4.6
  const rows = decklistRows(deck, regOf)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text('Pokémon TCG Deck List', W / 2, 16, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(90)
  doc.text('Play! Pokémon', W / 2, 21, { align: 'center' })
  doc.setTextColor(0)

  const label = (text: string, x: number, y: number) => {
    doc.setFontSize(6.5)
    doc.setTextColor(90)
    doc.text(text.toUpperCase(), x + 1.5, y + 3)
    doc.setTextColor(0)
  }
  const field = (name: string, value: string, x: number, y: number, w: number) => {
    doc.rect(x, y, w, 11)
    label(name, x, y)
    doc.setFontSize(10)
    doc.text(latin(value), x + 1.5, y + 8.6, { maxWidth: w - 3 })
  }
  const wide = IN * 0.62
  const narrow = IN - wide
  let y = 26
  field('Player Name', info.player, M, y, wide)
  field('Player ID', info.playerId, M + wide, y, narrow)
  y += 11
  field('Date of Birth (DD/MM/YYYY)', dmy(info.birth), M, y, narrow)
  doc.rect(M + narrow, y, wide, 11)
  label('Age Division', M + narrow, y)
  doc.setFontSize(9)
  const divs: [Division, string][] = [['junior', 'Junior'], ['senior', 'Senior'], ['master', 'Masters']]
  divs.forEach(([d, text], i) => {
    const x = M + narrow + 3 + i * 26
    doc.rect(x, y + 5.4, 3.4, 3.4)
    if (info.division === d) {
      doc.setFont('helvetica', 'bold')
      doc.text('X', x + 0.65, y + 8.3)
      doc.setFont('helvetica', 'normal')
    }
    doc.text(text, x + 5, y + 8.3)
  })
  y += 11
  field('Event Name', info.event, M, y, wide)
  field('Event Date (DD/MM/YYYY)', dmy(info.date), M + wide, y, narrow)
  y += 11
  field('Location', info.location, M, y, IN)
  y += 16

  type Col = [head: string, width: number, value: (r: DecklistRow) => string]
  /** Draws a section table at (x, top); returns the bottom y. */
  const table = (title: string, list: DecklistRow[], cols: Col[], x0: number, top: number) => {
    const w = cols.reduce((a, c) => a + c[1], 0)
    let yy = top
    doc.setFillColor(232, 232, 232)
    doc.rect(x0, yy, w, 6, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.text(`${title} (${list.reduce((a, r) => a + r.count, 0)})`, x0 + 1.5, yy + 4.3)
    yy += 6
    doc.setFontSize(6.5)
    let x = x0
    for (const [h, cw] of cols) {
      doc.text(h, x + 1.5, yy + 3.5)
      x += cw
    }
    doc.rect(x0, yy, w, 5)
    yy += 5
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    for (const r of list) {
      if (yy + ROW > 287) {
        doc.addPage()
        yy = 15
      }
      x = x0
      for (const [, cw, v] of cols) {
        doc.text(latin(v(r)), x + 1.5, yy + 3.4, { maxWidth: cw - 3 })
        x += cw
      }
      doc.setDrawColor(205, 205, 205)
      doc.line(x0, yy + ROW, x0 + w, yy + ROW)
      doc.setDrawColor(0, 0, 0)
      yy += ROW
    }
    return yy
  }
  const qty: Col = ['QTY', 11, (r) => String(r.count)]
  y = table('Pokémon', rows.pokemon, [qty, ['NAME', IN - 11 - 20 - 20 - 14, (r) => r.name], ['SET', 20, (r) => r.set], ['COLL #', 20, (r) => r.number], ['REG', 14, (r) => r.reg]], M, y) + 5
  // Trainer and Energy side by side, like the paper sheet.
  const tw = IN * 0.64
  const gap = 4
  const ew = IN - tw - gap
  const top = y
  const page = doc.getNumberOfPages()
  const tEnd = table('Trainer', rows.trainer, [qty, ['NAME', tw - 11, (r) => r.name]], M, top)
  const tPage = doc.getNumberOfPages()
  doc.setPage(page)
  const eEnd = table('Energy', rows.energy, [qty, ['NAME', ew - 11, (r) => r.name]], M + tw + gap, top)
  doc.setPage(tPage)
  const end = tPage > page ? tEnd : Math.max(tEnd, eEnd)
  doc.setFontSize(8)
  doc.setTextColor(90)
  doc.text(`Total: ${deck.total} cards`, W - M, Math.min(end + 6, 292), { align: 'right' })
  return doc.output('blob')
}
