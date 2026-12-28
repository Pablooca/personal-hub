/**
 * Questions out of a test PDF: the text of each page (with its position) turns
 * into lines in reading order, and the lines into questions, options and the
 * right answer. Pure functions, so they can be unit-tested without a PDF.
 *
 * Formats it knows (one correct answer, a)–d) or A)–D)):
 *  - Questions and a «Soluciones» list at the end ("1. a) (Pág. 20) …").
 *  - Two-column exams whose answers come in a separate file
 *    ("1. D   Batch. …"), with a part B of open questions ("B1. (2 p.) …")
 *    and their marked solutions.
 */

export interface PdfItem {
  str: string
  x: number
  /** From the bottom of the page (PDF coordinates). */
  y: number
  w: number
}
export interface PdfPage {
  width: number
  items: PdfItem[]
}

export interface ParsedQuestion {
  /** "1"…"35", or "B1" for an open question. */
  label: string
  kind: 'choice' | 'open'
  prompt: string
  options: string[]
  /** Index of the right option (null when the PDF does not say). */
  correct: number | null
  explanation: string
  /** Points of an open question ("(2 p.)"). */
  points: number | null
}

export interface ParsedTest {
  questions: ParsedQuestion[]
  /** Solutions found (in this file). */
  solved: number
}

const QUESTION = /^(\d{1,3})\.\s*(.*)$/
const OPTION = /^(?:⃝\s*)?([A-Fa-f])\)\s*(.*)$/
const OPEN = /^B(\d{1,2})\.\s*\((\d+(?:[.,]\d+)?)\s*p(?:untos?|\.)?\)\s*(.*)$/i
const SOLUTION = /^(\d{1,3})\.\s*([A-Fa-f])(?:\)\s*|\s+|$)(.*)$/
const MARKER = /^(\d{1,3}\.(\s|$)|[A-F]\)|⃝)/
const STOP = /^(Parte [A-Z]\b|Localiza tus fallos)/

type Line = { y: number; items: PdfItem[] }

function joinItems(items: PdfItem[]): string {
  let out = ''
  let end = -Infinity
  for (const it of items) {
    if (!it.str) continue
    if (out && it.x - end > 1.5 && !/\s$/.test(out) && !/^\s/.test(it.str)) out += ' '
    out += it.str
    end = it.x + it.w
  }
  return out.replace(/\s+/g, ' ').trim()
}

function groupLines(items: PdfItem[]): Line[] {
  const sorted = items.filter((i) => i.str.trim()).sort((a, b) => b.y - a.y || a.x - b.x)
  const lines: Line[] = []
  for (const it of sorted) {
    const last = lines.at(-1)
    if (last && Math.abs(last.y - it.y) <= 3) last.items.push(it)
    else lines.push({ y: it.y, items: [it] })
  }
  for (const l of lines) l.items.sort((a, b) => a.x - b.x)
  return lines
}

/** Lines of one page in reading order: full-width parts as they come, two-column bodies left column first. */
function pageText(page: PdfPage): string[] {
  // The page number (digits alone at the very bottom) goes.
  const minY = Math.min(...page.items.filter((i) => i.str.trim()).map((i) => i.y))
  const items = page.items.filter((i) => !(i.y - minY < 1 && /^\s*\d{1,3}\s*$/.test(i.str)))
  const lines = groupLines(items)
  const markers = items.filter((i) => MARKER.test(i.str.trim()))
  const right = markers.filter((m) => m.x > page.width * 0.4)
  if (right.length < 2 || markers.length - right.length < 2) return lines.map((l) => joinItems(l.items)).filter(Boolean)

  const split = Math.min(...right.map((m) => m.x)) - 2
  const top = Math.max(...markers.map((m) => m.y)) + 1
  const stop = lines.find((l) => l.y < top && STOP.test(joinItems(l.items)))
  const bottom = stop ? stop.y + 1 : -Infinity
  const out: string[] = []
  const left: string[] = []
  const rightCol: string[] = []
  for (const l of lines) {
    if (l.y > top || l.y < bottom) {
      if (l.y < bottom && (left.length || rightCol.length)) out.push(...left.splice(0), ...rightCol.splice(0))
      out.push(joinItems(l.items))
      continue
    }
    const a = joinItems(l.items.filter((i) => i.x < split))
    const b = joinItems(l.items.filter((i) => i.x >= split))
    if (a) left.push(a)
    if (b) rightCol.push(b)
  }
  out.push(...left, ...rightCol)
  return out.filter(Boolean)
}

/** Every line of the PDF in reading order, without page numbers or the running header of the pages after the first. */
export function pdfLines(pages: PdfPage[]): string[] {
  const out: string[] = []
  pages.forEach((p, i) => {
    const lines = pageText(p)
    if (i > 0 && lines.length && !MARKER.test(lines[0]) && !OPEN.test(lines[0]) && !SOLUTION.test(lines[0])) lines.shift()
    out.push(...lines)
  })
  return out
}

/** Appends a wrapped line, joining words cut with a hyphen ("confe-" + "rencia"). */
function append(text: string, more: string): string {
  if (!text) return more
  if (/\p{L}-$/u.test(text) && /^\p{Ll}/u.test(more)) return text.slice(0, -1) + more
  return `${text} ${more}`
}

const num = (s: string) => Number(s.replace(',', '.'))

/** Questions, options and (if the file has them) answers out of the lines of a test PDF. */
export function parseTest(lines: string[]): ParsedTest {
  const questions: ParsedQuestion[] = []
  const byLabel = new Map<string, ParsedQuestion>()
  let mode: 'questions' | 'solutions' | 'open-solutions' | 'skip' = 'questions'
  let current: ParsedQuestion | null = null
  let target: 'prompt' | 'option' | 'explanation' | null = null
  let solved = 0

  const get = (label: string, kind: ParsedQuestion['kind']) => {
    let q = byLabel.get(label)
    if (!q) {
      q = { label, kind, prompt: '', options: [], correct: null, explanation: '', points: null }
      byLabel.set(label, q)
      questions.push(q)
    }
    return q
  }
  const lastChoice = () => Math.max(0, ...questions.filter((q) => q.kind === 'choice').map((q) => Number(q.label)))

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    if (/^Soluciones\b/i.test(line) && !/^Soluciones\s+·/.test(line)) {
      mode = 'solutions'
      current = null
      continue
    }
    if (/^Parte B\b/i.test(line)) {
      mode = mode === 'questions' ? 'questions' : 'open-solutions'
      current = null
      continue
    }
    if (STOP.test(line)) {
      if (mode !== 'questions') mode = /^Localiza/.test(line) ? 'skip' : mode
      current = null
      continue
    }
    if (mode === 'skip') continue

    const open = line.match(OPEN)
    if (open) {
      const q = get(`B${open[1]}`, 'open')
      q.points = num(open[2])
      if (mode === 'questions') {
        q.prompt = open[3]
        target = 'prompt'
      } else {
        if (!q.prompt) q.prompt = open[3]
        target = 'explanation'
        solved++
      }
      current = q
      continue
    }

    if (mode === 'solutions') {
      const s = line.match(SOLUTION)
      if (s) {
        const q = get(s[1], 'choice')
        q.correct = s[2].toLowerCase().charCodeAt(0) - 97
        q.explanation = s[3].trim()
        current = q
        target = 'explanation'
        solved++
        continue
      }
    } else if (mode === 'questions') {
      const o = line.match(OPTION)
      if (o && current?.kind === 'choice' && o[1].toLowerCase().charCodeAt(0) - 97 === current.options.length) {
        current.options.push(o[2].trim())
        target = 'option'
        continue
      }
      const q = line.match(QUESTION)
      if (q && Number(q[1]) === lastChoice() + 1 && (!current || current.kind === 'choice')) {
        current = get(q[1], 'choice')
        current.prompt = q[2].trim()
        target = 'prompt'
        continue
      }
    }

    if (!current || !target) continue
    if (target === 'prompt') current.prompt = append(current.prompt, line)
    else if (target === 'option') current.options[current.options.length - 1] = append(current.options.at(-1)!, line)
    else current.explanation = append(current.explanation, line)
  }
  return { questions: questions.filter((q) => q.prompt || q.explanation), solved }
}

/** Puts the answers of a separate solutions file into the questions. */
export function mergeSolutions(test: ParsedTest, solutions: ParsedTest): ParsedTest {
  const sol = new Map(solutions.questions.map((q) => [q.label, q]))
  const questions = test.questions.map((q) => {
    const s = sol.get(q.label)
    if (!s) return q
    let explanation = s.explanation || q.explanation
    // An open question repeated in the solutions may wrap: what follows the statement is the solution.
    if (q.kind === 'open' && s.prompt) {
      const full = append(s.prompt, s.explanation)
      if (full.startsWith(q.prompt)) explanation = full.slice(q.prompt.length).trim()
    }
    return { ...q, correct: s.correct ?? q.correct, explanation, points: q.points ?? s.points }
  })
  return { questions, solved: questions.filter((q) => (q.kind === 'choice' ? q.correct !== null : q.explanation !== '')).length }
}

/** Questions that can be graded: choice questions with every option and a right answer. */
export const usable = (q: ParsedQuestion) => q.kind === 'open' || (q.options.length >= 2 && q.correct !== null && q.correct < q.options.length)

// ------------------------------------------------------------------ files

/** What a file name says about the test: unit/topic, level, mock number, whole syllabus, solutions file. */
export interface FileKey {
  code: string | null
  level: number | null
  mock: number | null
  global: boolean
  solutions: boolean
  /** Name without the solutions/statement suffix, to pair the two files of a mock exam. */
  stem: string
}

export function fileKey(fileName: string): FileKey {
  const base = fileName.replace(/\.pdf$/i, '')
  const code = base.match(/UA\s*_?(\d+)[\s_·.-]*T\s*_?(\d+)/i)
  const level = base.match(/Nivel[\s_]*(\d)/i)
  const mock = base.match(/Simulacro[\s_]*(\d+)/i)
  return {
    code: code ? `UA${Number(code[1])} T${code[2].padStart(2, '0')}` : null,
    level: level ? Number(level[1]) : null,
    mock: mock ? Number(mock[1]) : null,
    global: /global/i.test(base),
    solutions: /solucion|soluciones|solution/i.test(base),
    stem: base.replace(/[_\s-]*(enunciados?|soluci[oó]n(es)?|solutions?)$/i, ''),
  }
}

/** Same key in a test name ("UA1·T01 · Nivel 1 (Básico)", "Simulacro 3", "Global · Nivel 2"). */
export const nameKey = (name: string) => fileKey(name.replace(/·/g, ' '))

/** A readable name for a test made from a file. */
export function testName(k: FileKey, levels: Record<number, string>): string {
  const lv = k.level ? ` · Nivel ${k.level}${levels[k.level] ? ` (${levels[k.level]})` : ''}` : ''
  if (k.mock !== null) return `Simulacro ${k.mock}${/facil/i.test(k.stem) ? ' · fácil' : /medio/i.test(k.stem) ? ' · medio' : /dificil/i.test(k.stem) ? ' · difícil' : /examen/i.test(k.stem) ? ' · tipo examen' : ''}`
  if (k.code) return `${k.code.replace(' ', '·')}${lv}`
  if (k.global) return `Global${lv}`
  return k.stem.replace(/_/g, ' ').slice(0, 160)
}

/** Same test? Code, level, mock number and whole-syllabus must agree. */
export const sameTest = (a: FileKey, b: FileKey) =>
  (a.mock !== null || b.mock !== null ? a.mock === b.mock : a.code === b.code && a.global === b.global && a.level === b.level) && (a.code !== null || a.global || a.mock !== null)

/** Grade out of 10 (wrong answers do not take away). */
export const gradeOf = (correct: number, total: number) => (total ? Math.round((correct / total) * 1000) / 100 : 0)

// ------------------------------------------------------------------ import plan

export interface ImportItem {
  key: FileKey
  /** Files used (statement, and solutions when they come apart). */
  files: string[]
  test: ParsedTest
  /** Test of the subject it goes into, or null to create one. */
  existing: { id: string; name: string } | null
  name: string
  kind: 'topic' | 'global' | 'mock'
  topicId: string | null
  /** What is wrong, if anything (no solutions, questions without four options…). */
  warning: string
}

const base = (path: string) => path.split(/[\\/]/).pop() ?? path

/**
 * What each uploaded PDF becomes: statement and solutions files paired by name,
 * each matched to a test already in the subject (same unit, topic and level, or
 * same mock number) or to a new one in the right topic.
 */
export function planImport(
  files: { name: string; test: ParsedTest }[],
  tests: { id: string; name: string; path: string }[],
  topics: { id: string; name: string }[],
  levels: Record<number, string>,
): ImportItem[] {
  const keyed = files.map((f) => ({ ...f, key: fileKey(base(f.name)) }))
  const solutions = new Map(keyed.filter((f) => f.key.solutions).map((f) => [f.key.stem, f]))
  const used = new Set<string>()
  const out: ImportItem[] = []
  for (const f of keyed) {
    if (f.key.solutions && keyed.some((g) => !g.key.solutions && g.key.stem === f.key.stem)) continue
    const sol = f.key.solutions ? undefined : solutions.get(f.key.stem)
    const test = sol ? mergeSolutions(f.test, sol.test) : f.test
    const existing = tests.find((t) => !used.has(t.id) && (sameTest(f.key, nameKey(t.name)) || (t.path !== '' && fileKey(base(t.path.split('#')[0])).stem === f.key.stem))) ?? null
    if (existing) used.add(existing.id)
    const choice = test.questions.filter((q) => q.kind === 'choice')
    const broken = test.questions.filter((q) => !usable(q)).length
    const warning = !test.questions.length
      ? 'No se han encontrado preguntas'
      : f.key.solutions
        ? 'Solo están las soluciones: sube también el enunciado'
        : choice.length && choice.every((q) => q.correct === null)
          ? 'Sin respuestas correctas: sube también el PDF de soluciones'
          : broken
            ? `${broken} ${broken === 1 ? 'pregunta incompleta' : 'preguntas incompletas'} (se omiten)`
            : ''
    out.push({
      key: f.key,
      files: sol ? [f.name, sol.name] : [f.name],
      test,
      existing,
      name: existing?.name ?? testName(f.key, levels),
      kind: f.key.mock !== null ? 'mock' : f.key.global ? 'global' : 'topic',
      topicId: f.key.code ? (topics.find((t) => nameKey(t.name).code === f.key.code)?.id ?? null) : null,
      warning,
    })
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }))
}

// ------------------------------------------------------------------ grading

type Gradable = { label: string; kind: 'choice' | 'open'; correct: number | null; points: number | null }

/** Right answers out of the choice questions (blank counts as wrong; wrong ones take nothing away). */
export function scoreAnswers(questions: Gradable[], answers: Record<string, number>) {
  const choice = questions.filter((q) => q.kind === 'choice' && q.correct !== null)
  const correct = choice.filter((q) => answers[q.label] === q.correct).length
  return { correct, total: choice.length, score: gradeOf(correct, choice.length) }
}

/**
 * Grade with the open part, once every open question has its points: the test
 * weighs what the open part leaves (A 6 + B 4 → test × 0.6 + B). Null until then.
 */
export function withOpenPart(score: number, questions: Gradable[], open: Record<string, { points: number | null }>): number | null {
  const list = questions.filter((q) => q.kind === 'open')
  if (!list.length) return null
  const max = list.reduce((a, q) => a + (q.points ?? 0), 0)
  if (max <= 0 || max >= 10 || list.some((q) => open[q.label]?.points == null)) return null
  const got = list.reduce((a, q) => a + Math.min(q.points ?? 0, open[q.label]!.points!), 0)
  return Math.round((score * ((10 - max) / 10) + got) * 100) / 100
}

// ------------------------------------------------------------------ plan tasks

/**
 * The test of a plan task: the one it is linked to or, for a test task without
 * the link, the subject's test whose name (or unit, topic and level) matches its title.
 */
export function testOfItem<T extends { id: string; name: string; subject_id: string }>(item: { test_id: string | null; kind: string; title: string; subject_id: string | null }, tests: T[]): T | undefined {
  if (item.test_id) return tests.find((t) => t.id === item.test_id)
  if (item.kind !== 'test' && item.kind !== 'mock') return undefined
  const mine = tests.filter((t) => !item.subject_id || t.subject_id === item.subject_id)
  const title = item.title.toLowerCase()
  const byName = mine.filter((t) => title.includes(t.name.toLowerCase())).sort((a, b) => b.name.length - a.name.length)[0]
  if (byName) return byName
  const k = nameKey(item.title)
  return k.code || k.global || k.mock !== null ? mine.find((t) => sameTest(k, nameKey(t.name))) : undefined
}
