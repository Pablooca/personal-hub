/**
 * Reading the description and the technical notes of a project to show them formatted: they are kept
 * as plain text / light Markdown, so the user can still edit them as text.
 */

export interface NotesSection {
  title: string
  lines: string[]
}

export interface ParsedNotes {
  /** «Key: value» lines before the first section. */
  meta: [key: string, value: string][]
  /** Any other text before the first section. */
  intro: string[]
  sections: NotesSection[]
}

const META = /^([^:\n]{1,30}):\s+(.+)$/

export function parseNotes(text: string): ParsedNotes {
  const out: ParsedNotes = { meta: [], intro: [], sections: [] }
  let current: NotesSection | null = null
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd()
    const h = /^#{2,3}\s+(.+)$/.exec(line)
    if (h) {
      current = { title: h[1].trim(), lines: [] }
      out.sections.push(current)
      continue
    }
    if (current) {
      current.lines.push(line)
      continue
    }
    if (!line.trim()) continue
    const m = META.exec(line)
    if (m && !/https?:\/\//.test(m[1])) out.meta.push([m[1].trim(), m[2].trim()])
    else out.intro.push(line)
  }
  for (const s of out.sections) {
    while (s.lines.length && !s.lines[0].trim()) s.lines.shift()
    while (s.lines.length && !s.lines.at(-1)!.trim()) s.lines.pop()
  }
  return out
}

/** Sections about the data (what it is and where to download it): shown in a card of their own. */
export const isDataSection = (title: string) => /^(datos|descargar|fuentes de datos)/i.test(title.trim())

export interface Link {
  label: string
  url: string
}

/** «- label: https://…» → the label and the address. */
export function linkOf(line: string): Link | null {
  const m = /^(?:-\s+)?(.*?):?\s+(https?:\/\/\S+)$/.exec(line.trim())
  if (!m) return null
  return { label: m[1].replace(/:$/, '').trim() || m[2], url: m[2] }
}

export type NoteBlock =
  | { kind: 'ol'; items: string[] }
  | { kind: 'ul'; items: string[] }
  | { kind: 'check'; items: { done: boolean; text: string }[] }
  | { kind: 'code'; lines: string[] }
  | { kind: 'p'; text: string }

const COMMAND = /^(gh|git|mkdir|cd|npm|npx|uv|uvx|brew|curl|make|docker|cmake|mvn|\.\/mvnw|python3?|pip)\s/

/** Lines of a section grouped into lists, checklists, commands and paragraphs. */
export function blocksOf(lines: string[]): NoteBlock[] {
  const out: NoteBlock[] = []
  const last = () => out.at(-1)
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) {
      out.push({ kind: 'p', text: '' })
      continue
    }
    const check = /^-\s+\[( |x|X)\]\s+(.+)$/.exec(line)
    const ol = /^\d+[.)]\s+(.+)$/.exec(line)
    const ul = /^[-*]\s+(.+)$/.exec(line)
    const prev = last()
    if (check) {
      const item = { done: check[1] !== ' ', text: check[2] }
      if (prev?.kind === 'check') prev.items.push(item)
      else out.push({ kind: 'check', items: [item] })
    } else if (ol) {
      if (prev?.kind === 'ol') prev.items.push(ol[1])
      else out.push({ kind: 'ol', items: [ol[1]] })
    } else if (ul) {
      if (prev?.kind === 'ul') prev.items.push(ul[1])
      else out.push({ kind: 'ul', items: [ul[1]] })
    } else if (COMMAND.test(line)) {
      if (prev?.kind === 'code') prev.lines.push(line)
      else out.push({ kind: 'code', lines: [line] })
    } else if (prev?.kind === 'p' && prev.text) prev.text += ` ${line}`
    else out.push({ kind: 'p', text: line })
  }
  return out.filter((b) => b.kind !== 'p' || b.text)
}

/** «Term: explanation» at the start of a list item (glossary, patterns), when the term is short. */
export function termOf(item: string): [term: string, rest: string] | null {
  const m = /^([^:]{2,40}):\s+(.+)$/.exec(item)
  return m && !/https?:\/\//.test(m[1]) && !/[.]\s/.test(m[1]) ? [m[1], m[2]] : null
}

export interface ParsedDescription {
  /** First line «A · B · C», shown as tags. */
  tags: string[]
  parts: { heading: string | null; text: string }[]
}

const HEADING = /^[A-ZÁÉÍÓÚÑÜ¿?¡! ]{3,40}$/

export function parseDescription(text: string): ParsedDescription {
  const lines = text.split('\n')
  const first = lines[0]?.trim() ?? ''
  const tags = first.includes(' · ') && first.length < 160 && !/[.!?]\s/.test(first) ? first.split(' · ').map((t) => t.trim()).filter(Boolean) : []
  const parts: ParsedDescription['parts'] = []
  let heading: string | null = null
  let buf: string[] = []
  const flush = () => {
    const t = buf.join('\n').trim()
    if (t || heading) parts.push({ heading, text: t })
    buf = []
    heading = null
  }
  for (const line of tags.length ? lines.slice(1) : lines) {
    if (HEADING.test(line.trim())) {
      flush()
      heading = line.trim()
    } else buf.push(line)
  }
  flush()
  return { tags, parts: parts.filter((p) => p.text || p.heading) }
}
