/**
 * The small Markdown subset the cheat sheets are written in:
 * "## section", "### subsection", paragraphs, "- " lists, "- [ ]" checklists, "| tables |" and fenced code.
 * Inline `code` and **bold** are split by `inline`.
 */
export type Block =
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'check'; items: string[] }
  | { type: 'table'; head: string[]; rows: string[][] }
  | { type: 'code'; lang: string; code: string }

export interface Section {
  /** Slug of the title, used as anchor. */
  id: string
  title: string
  blocks: Block[]
}

const slug = (title: string) =>
  title
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim())

export function parseSheet(source: string): Section[] {
  const sections: Section[] = []
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  let paragraph: string[] = []
  let items: string[] = []
  let listType: 'list' | 'check' = 'list'

  const push = (block: Block) => sections[sections.length - 1]?.blocks.push(block)
  const flush = () => {
    if (paragraph.length) push({ type: 'paragraph', text: paragraph.join(' ') })
    if (items.length) push({ type: listType, items })
    paragraph = []
    items = []
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.startsWith('```')) {
      flush()
      const code: string[] = []
      for (i++; i < lines.length && lines[i] !== '```'; i++) code.push(lines[i])
      push({ type: 'code', lang: line.slice(3).trim(), code: code.join('\n') })
    } else if (line.startsWith('## ')) {
      flush()
      const title = line.slice(3).trim()
      sections.push({ id: slug(title), title, blocks: [] })
    } else if (line.startsWith('### ')) {
      flush()
      push({ type: 'heading', text: line.slice(4).trim() })
    } else if (line.startsWith('|')) {
      flush()
      const rows: string[][] = []
      for (; lines[i]?.startsWith('|'); i++) rows.push(cells(lines[i]))
      i--
      const [head, , ...body] = rows // the second row is the "---" separator
      push({ type: 'table', head, rows: body })
    } else if (line.startsWith('- ')) {
      const check = line.startsWith('- [ ] ')
      if (paragraph.length || (items.length && check !== (listType === 'check'))) flush()
      listType = check ? 'check' : 'list'
      items.push(line.slice(check ? 6 : 2).trim())
    } else if (!line.trim()) {
      flush()
    } else if (items.length) {
      items[items.length - 1] += ` ${line.trim()}`
    } else {
      paragraph.push(line.trim())
    }
  }
  flush()
  return sections
}

export interface Span {
  style: 'text' | 'code' | 'bold'
  text: string
}

export function inline(text: string): Span[] {
  return text
    .split(/(`[^`]+`|\*\*[^*]+\*\*)/)
    .filter(Boolean)
    .map((part) => {
      if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) return { style: 'code', text: part.slice(1, -1) }
      if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) return { style: 'bold', text: part.slice(2, -2) }
      return { style: 'text', text: part }
    })
}

const COMMENT: Record<string, RegExp> = {
  sql: /(^|\s)-- /,
  c: /(^|\s)\/\/ /,
  java: /(^|\s)\/\/ /,
  cuda: /(^|\s)\/\/ /,
  cpp: /(^|\s)\/\/ /,
  kotlin: /(^|\s)\/\/ /,
}
const HASH = /(^|\s)#!? /

/** Splits a line of code into [code, trailing comment], so comments can be dimmed. */
export function splitComment(lang: string, line: string): [string, string] {
  const m = (COMMENT[lang] ?? HASH).exec(line)
  if (!m) return [line, '']
  const at = m.index + m[1].length
  return [line.slice(0, at), line.slice(at)]
}
