/** Cheat sheets as an A4 PDF with selectable text (jsPDF is loaded only when exporting). */
import type { jsPDF } from 'jspdf'
import { inline, parseSheet, splitComment, type Block, type Span } from '../data/cheatsheets/parse.ts'
import { PILLAR_LABELS, type CheatSheet } from '../data/cheatsheets/types.ts'

/** The built-in jsPDF fonts only cover Latin-1. */
const latin = (s: string) =>
  s
    .replace(/\t/g, '    ')
    .replace(/→/g, '->')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/…/g, '...')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/[^\x20-\xff]/g, '?')

type Rgb = [number, number, number]
const INK: Rgb = [24, 28, 36]
const MUTED: Rgb = [100, 108, 120]
const ACCENT: Rgb = [63, 98, 18]
const PANEL: Rgb = [244, 246, 248]
const RULE: Rgb = [214, 219, 226]

const PAGE_W = 210
const M = 16
const W = PAGE_W - 2 * M
const BOTTOM = 280
const MM_PER_PT = 25.4 / 72

type Word = Span & { width: number; space: number }

class Writer {
  y = M
  doc: jsPDF

  constructor(doc: jsPDF) {
    this.doc = doc
  }

  room(height: number) {
    if (this.y + height > BOTTOM) this.newPage()
  }

  newPage() {
    this.doc.addPage()
    this.y = M
  }

  font(style: Span['style'], size: number, color: Rgb = INK) {
    if (style === 'code') this.doc.setFont('courier', 'normal')
    else this.doc.setFont('helvetica', style === 'bold' ? 'bold' : 'normal')
    this.doc.setFontSize(size)
    this.doc.setTextColor(...color)
  }

  /** Wraps mixed text, bold and code into lines of words. */
  layout(text: string, size: number, width: number, allBold = false): Word[][] {
    const lines: Word[][] = [[]]
    let x = 0
    let space = 0
    for (const span of inline(text)) {
      const style = allBold && span.style === 'text' ? 'bold' : span.style
      this.font(style, size)
      for (const piece of latin(span.text).split(/( +)/)) {
        if (!piece) continue
        if (!piece.trim()) {
          space = this.doc.getTextWidth(' ')
          continue
        }
        // Words longer than the line (URLs, long code) are cut to fit.
        for (let rest = piece; rest; ) {
          let part = rest
          while (part.length > 1 && this.doc.getTextWidth(part) > width) part = part.slice(0, -1)
          rest = rest.slice(part.length)
          const w = this.doc.getTextWidth(part)
          // Punctuation stays next to the code or bold text it follows.
          const glued = space === 0 && /^[.,;:)»?!]+$/.test(part)
          if (x > 0 && !glued && x + space + w > width) {
            lines.push([])
            x = 0
          }
          const gap = x > 0 ? space : 0
          lines[lines.length - 1].push({ style, text: part, width: w, space: gap })
          x += gap + w
          space = 0
        }
      }
    }
    return lines
  }

  line(words: Word[], x: number, y: number, size: number, color: Rgb = INK) {
    for (const w of words) {
      x += w.space
      this.font(w.style, size, color)
      this.doc.text(w.text, x, y)
      x += w.width
    }
  }

  text(text: string, size: number, { bold = false, indent = 0, color = INK }: { bold?: boolean; indent?: number; color?: Rgb } = {}) {
    const step = size * 0.5
    for (const words of this.layout(text, size, W - indent, bold)) {
      this.room(step)
      this.line(words, M + indent, this.y + step * 0.75, size, color)
      this.y += step
    }
  }

  table(head: string[], rows: string[][]) {
    const SIZE = 8.5
    const STEP = 4
    const PAD = 1.6
    const all = [head, ...rows]
    // Natural width of each column, then shrink the wide ones until the table fits.
    const natural = head.map((_, c) =>
      Math.max(...all.map((r, i) => this.layout(r[c] ?? '', SIZE, 1000, i === 0)[0].reduce((s, w) => s + w.space + w.width, 0))) + 2 * PAD,
    )
    const total = natural.reduce((a, b) => a + b, 0)
    const min = Math.min(24, W / head.length)
    const widths = total <= W ? natural.map((w) => (w * W) / total) : natural.map((w) => Math.max(min, (w * W) / total))
    const extra = widths.reduce((a, b) => a + b, 0) - W
    if (extra > 0) widths[widths.indexOf(Math.max(...widths))] -= extra

    const row = (cells: string[], isHead: boolean) => {
      const laid = widths.map((w, c) => this.layout(cells[c] ?? '', SIZE, w - 2 * PAD, isHead))
      const height = Math.max(...laid.map((l) => l.length)) * STEP + 2
      if (this.y + height > BOTTOM) {
        this.newPage()
        if (!isHead) row(head, true)
      }
      if (isHead) {
        this.doc.setFillColor(...PANEL)
        this.doc.rect(M, this.y, W, height, 'F')
      }
      let x = M
      laid.forEach((lines, c) => {
        lines.forEach((words, i) => this.line(words, x + PAD, this.y + 4 + i * STEP, SIZE))
        x += widths[c]
      })
      this.y += height
      this.doc.setDrawColor(...RULE)
      this.doc.setLineWidth(0.2)
      this.doc.line(M, this.y, M + W, this.y)
    }
    // Keep the header with the first row.
    this.room(16)
    row(head, true)
    for (const r of rows) row(r, false)
    this.y += 1
  }

  code(lang: string, code: string) {
    const SIZE = 8
    const STEP = 3.6
    const max = Math.floor((W - 6) / (SIZE * 0.6 * MM_PER_PT))
    // Courier is monospaced: cut long lines by length so the indentation survives.
    const lines = code.split('\n').flatMap((raw) => {
      const line = latin(raw)
      const split = splitComment(lang, line)[0].length
      const parts: { code: string; comment: string }[] = []
      for (let i = 0; i === 0 || i < line.length; i += max) {
        const at = Math.max(i, Math.min(split, i + max))
        parts.push({ code: line.slice(i, at), comment: line.slice(at, i + max) })
      }
      return parts
    })
    const pad = 1.5
    // Short blocks stay whole; long ones start with at least a few lines.
    this.room(Math.min(lines.length, lines.length <= 24 ? 24 : 8) * STEP + 2 * pad)
    const panel = (height: number) => {
      this.doc.setFillColor(...PANEL)
      this.doc.rect(M, this.y, W, height, 'F')
    }
    panel(pad)
    this.y += pad
    for (const [i, l] of lines.entries()) {
      // Never leave fewer than five lines alone on the next page.
      const left = lines.length - i
      this.room((i > 0 && left <= 5 ? left : 1) * STEP + pad)
      panel(STEP + pad)
      if (l.code.trim()) {
        this.font('code', SIZE)
        this.doc.text(l.code, M + 3, this.y + 2.7)
      }
      if (l.comment) {
        this.font('code', SIZE, MUTED)
        this.doc.text(l.comment, M + 3 + l.code.length * SIZE * 0.6 * MM_PER_PT, this.y + 2.7)
      }
      this.y += STEP
    }
    this.y += pad
  }

  block(b: Block) {
    if (b.type === 'code') this.code(b.lang, b.code)
    else if (b.type === 'table') this.table(b.head, b.rows)
    else if (b.type === 'heading') {
      this.y += 1.5
      this.room(22)
      this.text(b.text, 11, { bold: true })
    } else if (b.type === 'check') {
      for (const item of b.items) {
        this.room(5.5)
        this.doc.setDrawColor(...MUTED)
        this.doc.setLineWidth(0.25)
        this.doc.rect(M + 0.5, this.y + 1.1, 3, 3)
        this.text(item, 10, { indent: 6 })
        this.y += 1
      }
    } else if (b.type === 'list') {
      for (const item of b.items) {
        this.room(5)
        this.font('text', 10, ACCENT)
        this.doc.text('\xb7', M + 1.5, this.y + 3.75)
        this.text(item, 10, { indent: 5 })
        this.y += 0.7
      }
    } else this.text(b.text, 10)
    this.y += 2.2
  }
}

/** Writes one sheet starting on the current page. The index is filled in at the end, once pages are known. */
function writeSheet(w: Writer, sheet: CheatSheet) {
  const { doc } = w
  const first = doc.getNumberOfPages()
  const sections = parseSheet(sheet.source)
  const title = sheet.title ?? sheet.name
  doc.outline.add(null, title, { pageNumber: first })

  w.text(title, 26, { bold: true })
  w.text(sheet.version ? `Versión ${sheet.version}` : PILLAR_LABELS[sheet.pillar], 11, { color: MUTED })
  w.y += 3
  doc.setDrawColor(...ACCENT)
  doc.setLineWidth(0.8)
  doc.line(M, w.y, M + 24, w.y)
  w.y += 8
  w.text('Índice', 13, { bold: true })
  w.y += 2
  const INDEX_STEP = 6.2
  const indexY = w.y
  w.newPage()

  const pages: number[] = []
  sections.forEach((section, i) => {
    if (i > 0) w.y += 6
    w.room(46)
    pages.push(doc.getNumberOfPages())
    w.text(`${i + 1}. ${section.title}`, 14, { bold: true, color: ACCENT })
    w.y += 2
    section.blocks.forEach((b) => w.block(b))
  })

  w.y += 6
  w.room(14 + sheet.refs.length * 6)
  pages.push(doc.getNumberOfPages())
  w.text('Referencias', 14, { bold: true, color: ACCENT })
  w.y += 2
  for (const [title, url] of sheet.refs) {
    w.font('bold', 9.5)
    doc.text(latin(title), M, w.y + 3.5)
    const x = M + doc.getTextWidth(latin(title)) + 3
    w.font('text', 8.5, MUTED)
    // Long URLs are cut on paper; the link keeps the whole address.
    let shown = url.replace(/^https:\/\//, '')
    while (doc.getTextWidth(shown) > M + W - x) shown = shown.slice(0, -1)
    doc.textWithLink(shown, x, w.y + 3.5, { url })
    w.y += 6
  }

  const end = doc.getNumberOfPages()
  doc.setPage(first)
  ;[...sections.map((s, i) => `${i + 1}. ${s.title}`), 'Referencias'].forEach((title, i) => {
    const y = indexY + i * INDEX_STEP
    w.font('text', 10)
    doc.text(latin(title), M, y + 3.5)
    doc.text(String(pages[i]), M + W, y + 3.5, { align: 'right' })
    const from = M + doc.getTextWidth(latin(title)) + 2
    doc.setDrawColor(...RULE)
    doc.setLineWidth(0.2)
    doc.line(from, y + 3.5, M + W - 8, y + 3.5)
    doc.link(M, y, W, INDEX_STEP, { pageNumber: pages[i] })
  })
  for (let p = first; p <= end; p++) {
    doc.setPage(p)
    w.font('text', 8, MUTED)
    doc.text(latin(`${title} - Cheat Sheets`), M, 290)
    doc.text(String(p), M + W, 290, { align: 'right' })
  }
  doc.setPage(end)
}

/** Builds the PDF of one or several sheets, each one starting on its own page. */
export async function buildCheatsheetPdf(sheets: CheatSheet[]): Promise<jsPDF> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  doc.setProperties({ title: sheets.length === 1 ? `${sheets[0].title ?? sheets[0].name} - Cheat Sheets` : 'Cheat Sheets' })
  const w = new Writer(doc)
  sheets.forEach((sheet, i) => {
    if (i > 0) w.newPage()
    writeSheet(w, sheet)
  })
  return doc
}

export async function cheatsheetPdf(sheets: CheatSheet[]): Promise<void> {
  const doc = await buildCheatsheetPdf(sheets)
  doc.save(sheets.length === 1 ? `cheatsheet-${sheets[0].id}.pdf` : 'cheatsheets.pdf')
}
