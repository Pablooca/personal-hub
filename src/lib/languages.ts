/**
 * Languages: a thematic reference grammar per language (10 chapters, each with
 * sections tagged A1 · A2 · B1 · B2 · C1), vocabulary decks for Quizlet, guided
 * writings and an exercise bank for exams. Pure functions, unit-tested.
 */
import type { LanguageTask } from './dailyPlan.ts'
import type { LanguageId, LanguageStatus } from './types.ts'

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'] as const
export type Level = (typeof LEVELS)[number]
const levelIndex = (l: Level) => LEVELS.indexOf(l)

// ------------------------------------------------------------------ content types
export interface VocabEntry {
  /** With article (der/die/das, le/la, il/lo…) when it is a noun. */
  term: string
  /** Plural, irregular forms or gender notes. */
  form: string
  es: string
  example: string
}
export interface GrammarTable {
  title: string
  head: string[]
  rows: string[][]
}
export interface GrammarSheet {
  title: string
  intro: string
  rules: string[]
  tables: GrammarTable[]
  /** [target language, Spanish] */
  examples: [string, string][]
  traps: string[]
}
export interface Section extends GrammarSheet {
  level: Level
  /** Key part inside the chapter: "B1", or "B1b", "B1c" when a level has several sections. */
  part: string
}
export interface Deck {
  code: string // D1
  theme: string
  entries: VocabEntry[]
}
export interface WritingPrompt {
  level: Level
  title: string
  /** Context and task, in the target language. */
  prompt: string
  words: [number, number]
  /** Content points the text must cover. */
  points: string[]
  /** Grammar that must appear. */
  structures: string[]
}
export const EXERCISE_KINDS = ['cloze', 'trans', 'fix', 'choice'] as const
export type ExerciseKind = (typeof EXERCISE_KINDS)[number]
export interface Exercise {
  id: string
  level: Level
  kind: ExerciseKind
  prompt: string
  /** Accepted answers. */
  answers: string[]
  options?: string[]
  explanation: string
}
export interface Chapter {
  code: string // Cap01
  title: string
  goal: string
  sections: Section[]
  decks: Deck[]
  writings: WritingPrompt[]
  exercises: Exercise[]
}
export interface Course {
  language: LanguageId
  name: string
  reference: string
  /** Where the plan starts (German is a reactivation: A2). */
  startLevel: Level
  chapters: Chapter[]
}

// ------------------------------------------------------------------ source sheets (first drafts by unit)
export interface SheetPrompt {
  title: string
  prompt: string
  words: [number, number]
  points: string[]
  structures: string[]
}
export interface SheetUnit {
  code: string
  title: string
  level: string
  goal: string
  topics: { code: string; title: string; theme: string; grammar: GrammarSheet; vocab: VocabEntry[] }[]
  writing: SheetPrompt
  alternatives: SheetPrompt[]
}

// ------------------------------------------------------------------ authoring helpers
/** "der Bahnhof | die Bahnhöfe | la estación | Wir treffen uns am Bahnhof." */
export function vocab(lines: string): VocabEntry[] {
  return lines
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [term = '', form = '', es = '', example = ''] = l.split('|').map((x) => x.trim())
      return { term, form, es, example }
    })
}

/**
 * A section written in a compact format, one item per line:
 *   R: rule · T: table title | head 1 | head 2 · "| a | b" (row) · E: target || español · X: trap
 */
export function sec(level: Level, title: string, intro: string, body: string): Section {
  const s: Section = { level, part: level, title, intro, rules: [], tables: [], examples: [], traps: [] }
  for (const raw of body.split('\n')) {
    const l = raw.trim()
    if (!l) continue
    if (l.startsWith('R:')) s.rules.push(l.slice(2).trim())
    else if (l.startsWith('X:')) s.traps.push(l.slice(2).trim())
    else if (l.startsWith('E:')) {
      const [a, b = ''] = l.slice(2).split('||').map((x) => x.trim())
      s.examples.push([a, b])
    } else if (l.startsWith('T:')) {
      const [t, ...head] = l.slice(2).split('|').map((x) => x.trim())
      s.tables.push({ title: t, head, rows: [] })
    } else if (l.startsWith('|')) s.tables.at(-1)?.rows.push(l.slice(1).split('|').map((x) => x.trim()).filter((x, i, a) => x || i < a.length - 1))
  }
  // "T: Tiempo | Preposición | Ejemplo" with 3-column rows: the title is also the first heading.
  for (const t of s.tables) if (t.rows.length && t.rows.every((r) => r.length === t.head.length + 1)) t.head = [t.title, ...t.head]
  return s
}

/** A source sheet reused as a section of the reference grammar. */
export const fromSheet = (level: Level, g: GrammarSheet): Section => ({ level, part: level, ...g })

/** A chapter: sections sorted by level, with "B1b", "B1c"… when a level repeats. */
export function chapter(code: string, title: string, goal: string, c: { sections: Section[]; decks: Deck[]; writings: WritingPrompt[]; exercises: string }): Chapter {
  const seen = new Map<Level, number>()
  const sections = [...c.sections]
    .sort((a, b) => levelIndex(a.level) - levelIndex(b.level))
    .map((s) => {
      const n = seen.get(s.level) ?? 0
      seen.set(s.level, n + 1)
      return { ...s, part: n ? `${s.level}${String.fromCharCode(97 + n)}` : s.level }
    })
  return { code, title, goal, sections, decks: c.decks, writings: c.writings, exercises: ex(code, c.exercises) }
}
export const deck = (code: string, theme: string, entries: VocabEntry[]): Deck => ({ code, theme, entries })
export const fromPrompt = (level: Level, p: SheetPrompt): WritingPrompt => ({ level, ...p })

/** W(level, title, min-max, prompt, "point; point", "structure; structure") */
export function w(level: Level, title: string, words: string, prompt: string, points: string, structures: string): WritingPrompt {
  const [a, b] = words.split('-').map(Number)
  return { level, title, prompt, words: [a, b || a], points: points.split(';').map((x) => x.trim()).filter(Boolean), structures: structures.split(';').map((x) => x.trim()).filter(Boolean) }
}

/**
 * Exercises, one per line: kind | level | prompt | answer ~ other answer | explanation | option; option
 * (options only for "choice"). Ids are stable: chapter + line number.
 */
export function ex(chapter: string, body: string): Exercise[] {
  const out: Exercise[] = []
  let n = 0
  for (const raw of body.split('\n')) {
    const l = raw.trim()
    if (!l) continue
    const [kind, level, prompt, answers = '', explanation = '', options = ''] = l.split('|').map((x) => x.trim())
    n++
    out.push({
      id: `${chapter}-${n}`,
      kind: kind as ExerciseKind,
      level: level as Level,
      prompt,
      answers: answers.split('~').map((x) => x.trim()).filter(Boolean),
      explanation,
      ...(options ? { options: options.split(';').map((x) => x.trim()).filter(Boolean) } : {}),
    })
  }
  return out
}

// ------------------------------------------------------------------ keys
export const sectionKey = (l: LanguageId, chapter: string, part: string) => `${l}-${chapter}-${part}`
export const deckKey = (l: LanguageId, chapter: string, d: string) => `${l}-${chapter}-${d}`
/** Extra deck "Vocabulario de apoyo para redacción" of a chapter. */
export const supportKey = (l: LanguageId, chapter: string) => `${l}-${chapter}-W`
export const chapterOf = (key: string) => key.split('-').slice(0, 2).join('-')
/** "de-Cap03-B1" → { chapter: 'Cap03', part: 'B1' } */
export function parseKey(key: string): { language: LanguageId; chapter: string; part: string } {
  const [language, chapter = '', part = ''] = key.split('-')
  return { language: language as LanguageId, chapter, part }
}

/** Quizlet "Importar": term TAB definition, one card per line. */
export function quizletText(list: VocabEntry[]): string {
  return list
    .map((v) => {
      const front = v.form && v.form !== '—' ? `${v.term} (${v.form})` : v.term
      const back = v.example ? `${v.es} — ${v.example}` : v.es
      return `${front.replace(/[\t\n]+/g, ' ')}\t${back.replace(/[\t\n]+/g, ' ')}`
    })
    .join('\n')
}

export const countWords = (text: string) => (text.trim() ? text.trim().split(/\s+/u).length : 0)

// ------------------------------------------------------------------ phases
export const LANGUAGE_NAMES: Record<LanguageId, string> = { de: 'Alemán', fr: 'Francés', it: 'Italiano' }
export const LANGUAGE_FLAGS: Record<LanguageId, string> = { de: '🇩🇪', fr: '🇫🇷', it: '🇮🇹' }
export const STATUS_LABELS: Record<LanguageStatus, string> = { active: 'Activo', maintenance: 'Mantenimiento', waiting: 'En espera' }

export const PHASES: { n: number; title: string; detail: string; status: Record<LanguageId, LanguageStatus> }[] = [
  { n: 1, title: 'Fase 1 · Reactivación del alemán', detail: 'Alemán como único idioma activo: recuperar los 9 años de estudio, consolidar B1 y avanzar hacia B2/C1 sin mezclar lenguas.', status: { de: 'active', fr: 'waiting', it: 'waiting' } },
  { n: 2, title: 'Fase 2 · Alemán + arranque del francés', detail: 'Consolidar el alemán y empezar el francés desde cero, alternando días para que no interfieran.', status: { de: 'active', fr: 'active', it: 'waiting' } },
  { n: 3, title: 'Fase 3 · Mantenimiento + francés + italiano', detail: 'Alemán en mantenimiento (repasos semanales), francés activo y arranque del italiano desde cero: con el francés asentado se evita confundir las dos lenguas romances.', status: { de: 'maintenance', fr: 'active', it: 'active' } },
]

export function languageStatus(phase: number, overrides: Partial<Record<LanguageId, LanguageStatus>>): Record<LanguageId, LanguageStatus> {
  const base = (PHASES.find((p) => p.n === phase) ?? PHASES[0]).status
  return { de: overrides.de ?? base.de, fr: overrides.fr ?? base.fr, it: overrides.it ?? base.it }
}

// ------------------------------------------------------------------ progress
export interface LessonState {
  grammar: boolean
  vocab: boolean
}
export interface LevelProgress {
  level: Level
  sections: number
  done: number
  percent: number
}
export interface CourseProgress {
  levels: LevelProgress[]
  sections: number
  sectionsDone: number
  decks: number
  decksDone: number
  writings: number
  graded: number
  average: number | null
  /** First section not studied, from the start level on. */
  next: { chapter: Chapter; section: Section } | null
  /** Highest level with something studied. */
  reached: Level | null
}

/** Sections in study order: by level (from `from`), then chapter. */
export function studyOrder(course: Course, from: Level = course.startLevel): { chapter: Chapter; section: Section }[] {
  const out: { chapter: Chapter; section: Section }[] = []
  for (const lv of LEVELS.slice(levelIndex(from))) for (const c of course.chapters) for (const s of c.sections) if (s.level === lv) out.push({ chapter: c, section: s })
  return out
}

export function courseProgress(course: Course, state: (key: string) => LessonState, writings: { unit: string; grade: number | null }[]): CourseProgress {
  const levels: LevelProgress[] = LEVELS.map((level) => ({ level, sections: 0, done: 0, percent: 0 }))
  let decks = 0
  let decksDone = 0
  let reached: Level | null = null
  for (const c of course.chapters) {
    for (const s of c.sections) {
      const lp = levels[levelIndex(s.level)]
      lp.sections++
      if (state(sectionKey(course.language, c.code, s.part)).grammar) {
        lp.done++
        if (!reached || levelIndex(s.level) > levelIndex(reached)) reached = s.level
      }
    }
    for (const d of c.decks) {
      decks++
      if (state(deckKey(course.language, c.code, d.code)).vocab) decksDone++
    }
  }
  for (const l of levels) l.percent = l.sections ? Math.round((l.done / l.sections) * 100) : 0
  const mine = writings.filter((x) => x.unit.startsWith(`${course.language}-`))
  const graded = mine.filter((x) => x.grade !== null)
  const next = studyOrder(course).find((x) => !state(sectionKey(course.language, x.chapter.code, x.section.part)).grammar) ?? null
  return {
    levels,
    sections: levels.reduce((a, l) => a + l.sections, 0),
    sectionsDone: levels.reduce((a, l) => a + l.done, 0),
    decks,
    decksDone,
    writings: mine.length,
    graded: graded.length,
    average: graded.length ? Math.round((graded.reduce((a, x) => a + (x.grade as number), 0) / graded.length) * 10) / 10 : null,
    next,
    reached,
  }
}

/** The writing the system assigns for a chapter and level (closest level at or below, else the first). */
export function assignedWriting(chapter: Chapter, level: Level): { prompt: WritingPrompt; alternatives: WritingPrompt[] } | null {
  if (!chapter.writings.length) return null
  const sorted = [...chapter.writings].sort((a, b) => levelIndex(b.level) - levelIndex(a.level))
  const prompt = sorted.find((p) => levelIndex(p.level) <= levelIndex(level)) ?? chapter.writings[0]
  return { prompt, alternatives: chapter.writings.filter((p) => p !== prompt) }
}

// ------------------------------------------------------------------ queue for the daily plan
export const TASK_MINUTES = { grammar: 30, vocab: 25, writing: 40, review: 20, test: 20 } as const

/**
 * Next tasks of each active language, interleaved, and a review per language in
 * maintenance. Per language: grammar, deck, grammar, writing, grammar, exam, then
 * alternating grammar and decks. Done or already planned tasks ("key:task") are skipped.
 */
export function languageQueue(
  courses: Course[],
  status: Record<LanguageId, LanguageStatus>,
  state: (key: string) => LessonState,
  hasWriting: (key: string) => boolean,
  planned: ReadonlySet<string>,
): { queue: LanguageTask[]; maintenance: LanguageTask[] } {
  const lists: LanguageTask[][] = []
  const maintenance: LanguageTask[] = []
  for (const c of courses) {
    const st = status[c.language]
    if (st === 'waiting' || !c.chapters.length) continue
    const name = LANGUAGE_NAMES[c.language]
    const grammar: LanguageTask[] = []
    for (const { chapter, section } of studyOrder(c)) {
      const key = sectionKey(c.language, chapter.code, section.part)
      if (state(key).grammar || planned.has(`${key}:grammar`)) continue
      grammar.push({ language: c.language, lesson: key, task: 'grammar', title: `${name} [${section.level}] · ${chapter.code.replace('Cap', 'Cap. ')} · ${section.title}`, detail: 'Lee el apartado, pásalo a tus apuntes con tus propias tablas y escribe 5 frases propias. Márcalo como estudiado en Idiomas.', minutes: TASK_MINUTES.grammar })
    }
    const decks: LanguageTask[] = []
    for (const ch of c.chapters)
      for (const d of ch.decks) {
        const key = deckKey(c.language, ch.code, d.code)
        if (state(key).vocab || planned.has(`${key}:vocab`)) continue
        decks.push({ language: c.language, lesson: key, task: 'vocab', title: `${name} · ${ch.code.replace('Cap', 'Cap. ')} · Vocabulario «${d.theme}» → Quizlet`, detail: `Copia el mazo (${d.entries.length} términos) a Quizlet, estúdialo en modo Aprender y márcalo como importado.`, minutes: TASK_MINUTES.vocab })
      }
    if (st === 'maintenance') {
      // Review the last deck studied (or the first one) and sit a short exam every other week.
      let last: string | null = null
      for (const ch of c.chapters) for (const d of ch.decks) if (state(deckKey(c.language, ch.code, d.code)).vocab) last = deckKey(c.language, ch.code, d.code)
      const key = last ?? deckKey(c.language, c.chapters[0].code, c.chapters[0].decks[0]?.code ?? 'D1')
      if (!planned.has(`${key}:review`))
        maintenance.push({ language: c.language, lesson: key, task: 'review', title: `${name} · Mantenimiento: repaso de vocabulario y examen corto`, detail: 'Repasa el mazo en Quizlet (modo Aprender) y haz un «Examen inteligente de repaso» de 10 preguntas.', minutes: TASK_MINUTES.review })
      continue
    }
    const list: LanguageTask[] = []
    const next = studyOrder(c).find((x) => !state(sectionKey(c.language, x.chapter.code, x.section.part)).grammar)
    if (next) {
      const wkey = sectionKey(c.language, next.chapter.code, next.section.level)
      const a = assignedWriting(next.chapter, next.section.level)
      if (a && !hasWriting(wkey) && !planned.has(`${wkey}:writing`))
        list.push({ language: c.language, lesson: wkey, task: 'writing', title: `${name} [${a.prompt.level}] · Redacción: ${a.prompt.title}`, detail: `${a.prompt.words[0]}–${a.prompt.words[1]} palabras. Puntos: ${a.prompt.points.join('; ')}. Estructuras obligatorias: ${a.prompt.structures.join('; ')}.`, minutes: TASK_MINUTES.writing })
    }
    const testKey = `${c.language}-exam`
    const test: LanguageTask | null = planned.has(`${testKey}:test`) ? null : { language: c.language, lesson: testKey, task: 'test', title: `${name} · Examen inteligente de repaso (10 preguntas)`, detail: 'Idiomas → Exámenes: prioriza lo estudiado, lo importado en Quizlet y tus fallos anteriores.', minutes: TASK_MINUTES.test }
    // Interleave: g, v, g, writing, g, test, then g/v alternating.
    const g = [...grammar]
    const v = [...decks]
    const head: (LanguageTask | undefined)[] = [g.shift(), v.shift(), g.shift(), list.shift(), g.shift(), test ?? undefined]
    for (const t of head) if (t) list.push(t)
    for (let i = 0; g.length || v.length; i++) {
      const a = g.shift()
      if (a) list.push(a)
      if ((i % 2 === 1 || !a) && v.length) list.push(v.shift()!)
    }
    lists.push(list)
  }
  const queue: LanguageTask[] = []
  for (let i = 0; lists.some((l) => i < l.length); i++) for (const l of lists) if (i < l.length) queue.push(l[i])
  return { queue, maintenance }
}

// ------------------------------------------------------------------ exams
export type QuestionKind = ExerciseKind | 'vocab' | 'vocabChoice'
export const QUESTION_LABELS: Record<QuestionKind, string> = {
  cloze: 'Completar (cloze)',
  trans: 'Transformación',
  fix: 'Corrección de errores',
  choice: 'Opción múltiple',
  vocab: 'Vocabulario activo',
  vocabChoice: 'Vocabulario en contexto',
}
export interface Question {
  id: string
  chapter: string
  level: Level | null
  kind: QuestionKind
  prompt: string
  options?: string[]
  answers: string[]
  explanation: string
}
export type ExamFocus = 'grammar' | 'vocab' | 'mixed'
export interface ExamConfig {
  chapters: string[]
  levels: Level[]
  focus: ExamFocus
  length: number
  /** Prioritise what was studied, imported to Quizlet, added by hand and failed before. */
  smart: boolean
}
export interface ExamContext {
  studied: ReadonlySet<string>
  quizlet: ReadonlySet<string>
  /** Extra cards: deck key → entries. */
  extra: ReadonlyMap<string, VocabEntry[]>
  /** Times each question id was failed. */
  failures: ReadonlyMap<string, number>
}

/** Small seeded generator so an exam can be rebuilt from its seed. */
export function rng(seed: number): () => number {
  let a = seed >>> 0 || 1
  return () => {
    a ^= a << 13
    a ^= a >>> 17
    a ^= a << 5
    return ((a >>> 0) % 1_000_000) / 1_000_000
  }
}

/** "der Bahnhof" → "Bahnhof"; "sich freuen auf (+ Akk.)" → "freuen". */
const bareWord = (term: string) =>
  term
    .replace(/\(.*?\)/g, '')
    .replace(/^(der|die|das|le|la|les|l’|l'|un|une|il|lo|gli|i|uno|sich|se|s’)\s+/i, '')
    .split(/\s+/)[0]
    ?.replace(/[^\p{L}-]/gu, '') ?? ''

function maskExample(v: VocabEntry): string {
  const word = bareWord(v.term)
  if (word.length < 3 || !v.example) return ''
  const re = new RegExp(`\\b${word.slice(0, Math.max(3, word.length - 2)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\p{L}*`, 'giu')
  return re.test(v.example) ? v.example.replace(re, '___') : ''
}

const stripNotes = (s: string) => s.replace(/\s*\(.*?\)\s*/g, ' ').trim()

function vocabQuestions(language: LanguageId, chapter: string, deckId: string, entries: VocabEntry[], all: VocabEntry[], rand: () => number): Question[] {
  return entries.map((v, i) => {
    const masked = maskExample(v)
    const multiple = rand() < 0.4 && all.length >= 4
    if (multiple) {
      const others = all.filter((x) => x.term !== v.term).sort(() => rand() - 0.5).slice(0, 3).map((x) => x.term)
      return {
        id: `${language}-${chapter}-${deckId}-${i}`,
        chapter,
        level: null,
        kind: 'vocabChoice',
        prompt: masked ? `${masked}  («${v.es}»)` : `¿Cuál significa «${v.es}»?`,
        options: [v.term, ...others].sort(() => rand() - 0.5),
        answers: [v.term],
        explanation: `${v.term}${v.form && v.form !== '—' ? ` (${v.form})` : ''} = ${v.es}. ${v.example}`,
      }
    }
    return {
      id: `${language}-${chapter}-${deckId}-${i}`,
      chapter,
      level: null,
      kind: 'vocab',
      prompt: `Escribe el término (con artículo si es sustantivo): «${v.es}»${masked ? ` — ${masked}` : ''}`,
      answers: [v.term, stripNotes(v.term)],
      explanation: `${v.term}${v.form && v.form !== '—' ? ` (${v.form})` : ''}. Ejemplo: ${v.example}`,
    }
  })
}

/** Questions of an exam, weighted towards what matters when `smart` is on. */
export function buildExam(course: Course, cfg: ExamConfig, ctx: ExamContext, seed = Date.now()): Question[] {
  const rand = rng(seed)
  const L = course.language
  let chapters = course.chapters.filter((c) => cfg.chapters.includes(c.code))
  let levels = new Set(cfg.levels)
  if (cfg.smart) {
    const touched = course.chapters.filter((c) => c.sections.some((s) => ctx.studied.has(sectionKey(L, c.code, s.part))) || c.decks.some((d) => ctx.quizlet.has(deckKey(L, c.code, d.code))) || ctx.extra.has(supportKey(L, c.code)))
    if (touched.length) chapters = touched
    const studiedLevels = LEVELS.filter((lv) => course.chapters.some((c) => c.sections.some((s) => s.level === lv && ctx.studied.has(sectionKey(L, c.code, s.part)))))
    if (studiedLevels.length) levels = new Set(LEVELS.slice(0, levelIndex(studiedLevels.at(-1)!) + 1))
  }
  if (!chapters.length) chapters = course.chapters
  const grammar: { q: Question; weight: number }[] = []
  const words: { q: Question; weight: number }[] = []
  for (const c of chapters) {
    for (const e of c.exercises) {
      if (!levels.has(e.level)) continue
      const studied = c.sections.some((s) => s.level === e.level && ctx.studied.has(sectionKey(L, c.code, s.part)))
      const id = `${L}-${e.id}`
      const failed = ctx.failures.get(id) ?? 0
      const weight = cfg.smart ? 1 + (studied ? 2 : 0) + failed * 3 : 1
      grammar.push({ q: { id, chapter: c.code, level: e.level, kind: e.kind, prompt: e.prompt, options: e.options ? [...e.options].sort(() => rand() - 0.5) : undefined, answers: e.answers, explanation: e.explanation }, weight })
    }
    const all = c.decks.flatMap((d) => d.entries)
    for (const d of c.decks) {
      const imported = ctx.quizlet.has(deckKey(L, c.code, d.code))
      for (const q of vocabQuestions(L, c.code, d.code, d.entries, all, rand)) words.push({ q, weight: cfg.smart ? 1 + (imported ? 2 : 0) + (ctx.failures.get(q.id) ?? 0) * 3 : 1 })
    }
    for (const [key, list] of ctx.extra) {
      if (chapterOf(key) !== `${L}-${c.code}`) continue
      for (const q of vocabQuestions(L, c.code, `x${key.split('-')[2]}`, list, [...all, ...list], rand)) words.push({ q, weight: cfg.smart ? 3 + (ctx.failures.get(q.id) ?? 0) * 3 : 1 })
    }
  }
  const wantGrammar = cfg.focus === 'grammar' ? cfg.length : cfg.focus === 'vocab' ? 0 : Math.round(cfg.length * 0.6)
  const pick = (pool: { q: Question; weight: number }[], n: number) => {
    const out: Question[] = []
    const left = [...pool]
    while (out.length < n && left.length) {
      const total = left.reduce((a, x) => a + x.weight, 0)
      let r = rand() * total
      let i = 0
      for (; i < left.length - 1; i++) {
        r -= left[i].weight
        if (r <= 0) break
      }
      out.push(left.splice(i, 1)[0].q)
    }
    return out
  }
  const g = pick(grammar, Math.min(wantGrammar, grammar.length))
  const v = cfg.focus === 'grammar' ? [] : pick(words, cfg.length - g.length)
  const extraG = g.length + v.length < cfg.length && cfg.focus !== 'vocab' ? pick(grammar.filter((x) => !g.includes(x.q)), cfg.length - g.length - v.length) : []
  return [...g, ...extraG, ...v].sort(() => rand() - 0.5)
}

/** Lenient comparison: case, spaces, quotes and final punctuation do not matter. */
export function normalize(s: string): string {
  return s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’`´]/g, "'")
    .replace(/[«»"„“”]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([,;:])\s*/g, '$1 ')
    .replace(/[.!?¡¿\s]+$/g, '')
    .replace(/^[.!?¡¿\s]+/g, '')
    .trim()
}
export const isCorrect = (q: Question, answer: string) => q.answers.some((a) => normalize(a) === normalize(answer))

export interface ExamResult {
  total: number
  correct: number
  /** Out of 10, one decimal. */
  score: number
  byChapter: Record<string, { total: number; correct: number }>
  byKind: Partial<Record<QuestionKind, { total: number; correct: number }>>
  failures: string[]
}
export function gradeExam(questions: Question[], answers: Record<string, string>): ExamResult {
  const r: ExamResult = { total: questions.length, correct: 0, score: 0, byChapter: {}, byKind: {}, failures: [] }
  for (const q of questions) {
    const ok = isCorrect(q, answers[q.id] ?? '')
    if (ok) r.correct++
    else r.failures.push(q.id)
    const c = (r.byChapter[q.chapter] ??= { total: 0, correct: 0 })
    const k = (r.byKind[q.kind] ??= { total: 0, correct: 0 })
    c.total++
    k.total++
    if (ok) {
      c.correct++
      k.correct++
    }
  }
  r.score = r.total ? Math.round((r.correct / r.total) * 100) / 10 : 0
  return r
}
