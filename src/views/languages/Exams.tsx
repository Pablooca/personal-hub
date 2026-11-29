import { useMemo, useState } from 'react'
import { BrainCircuit, CheckCircle2, ListChecks, XCircle } from 'lucide-react'
import { LineChart } from '../../components/LineChart'
import { Button, Card, Empty, Segmented, Stat, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import { fmtDay } from '../../lib/studyPlan'
import { LEVELS, QUESTION_LABELS, buildExam, gradeExam, isCorrect, type Course, type ExamFocus, type ExamResult, type Level, type Question, type QuestionKind } from '../../lib/languages'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'
import { usePlannerActions } from '../../state/usePlanner'
import { LevelTag, useLanguageState } from './parts'

type LevelMode = 'exact' | 'cumulative'

export function Exams({ course }: { course: Course }) {
  const { data, create } = useData()
  const { completeTask } = usePlannerActions()
  const toast = useToast()
  const { exams, extra } = useLanguageState(course)
  const [chapters, setChapters] = useState<string[]>([])
  const [levels, setLevels] = useState<Level[]>(['A2'])
  const [mode, setMode] = useState<LevelMode>('exact')
  const [focus, setFocus] = useState<ExamFocus>('mixed')
  const [length, setLength] = useState(10)
  const [exam, setExam] = useState<{ title: string; questions: Question[]; smart: boolean; config: Record<string, unknown> } | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [result, setResult] = useState<ExamResult | null>(null)

  const ctx = useMemo(() => {
    const studied = new Set(data.language_progress.filter((p) => p.language === course.language && p.grammar_done).map((p) => p.lesson))
    const quizlet = new Set(data.language_progress.filter((p) => p.language === course.language && p.quizlet_done).map((p) => p.lesson))
    const failures = new Map<string, number>()
    for (const e of exams) for (const id of e.failures) failures.set(id, (failures.get(id) ?? 0) + 1)
    return { studied, quizlet, extra, failures }
  }, [data.language_progress, course.language, exams, extra])

  const chosenLevels = mode === 'exact' ? levels : LEVELS.slice(0, Math.max(...levels.map((l) => LEVELS.indexOf(l))) + 1)

  function start(smart: boolean) {
    const config = { chapters: chapters.length ? chapters : course.chapters.map((c) => c.code), levels: chosenLevels, focus, length, smart }
    const questions = buildExam(course, smart ? { ...config, chapters: [], levels: [], focus: 'mixed' } : config, ctx)
    if (!questions.length) {
      toast('error', 'No hay preguntas para esa combinación: amplía capítulos o niveles.')
      return
    }
    const title = smart ? 'Examen inteligente de repaso' : `${focus === 'grammar' ? 'Gramática' : focus === 'vocab' ? 'Vocabulario' : 'Mixto'} · ${chosenLevels.length === 1 ? chosenLevels[0] : `${chosenLevels[0]}–${chosenLevels.at(-1)}`}`
    setExam({ title, questions, smart, config })
    setAnswers({})
    setResult(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function finish() {
    if (!exam) return
    const r = gradeExam(exam.questions, answers)
    setResult(r)
    await create('language_exams', {
      language: course.language,
      title: exam.title,
      config: exam.config,
      total: r.total,
      correct: r.correct,
      score: r.score,
      breakdown: { byChapter: r.byChapter, byKind: r.byKind },
      failures: r.failures,
      taken_on: toDateKey(new Date()),
    })
    await completeTask(course.language, `${course.language}-exam`, 'test')
    toast('success', `Examen corregido: ${r.score.toLocaleString('es-ES')} / 10`)
  }

  const points = exams.map((e, i) => ({ x: i, y: e.score, label: fmtDay(e.taken_on), detail: e.title }))
  const average = exams.length ? exams.reduce((a, e) => a + e.score, 0) / exams.length : null

  if (exam)
    return (
      <div className="space-y-4">
        <Card
          title={
            <span className="flex items-center gap-2">
              <ListChecks className="size-4 text-accent" /> {exam.title}
            </span>
          }
          action={
            <Button size="sm" variant="ghost" onClick={() => setExam(null)}>
              {result ? 'Volver' : 'Abandonar'}
            </Button>
          }
        >
          {result && <ResultSummary result={result} course={course} />}
          <ol className="mt-2 space-y-3">
            {exam.questions.map((q, i) => (
              <QuestionItem key={q.id} n={i + 1} q={q} value={answers[q.id] ?? ''} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} checked={Boolean(result)} />
            ))}
          </ol>
          {!result && (
            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="num text-xs text-muted">
                {Object.values(answers).filter((v) => v.trim()).length}/{exam.questions.length} respondidas
              </span>
              <Button variant="primary" onClick={() => void finish()}>
                Corregir examen
              </Button>
            </div>
          )}
        </Card>
      </div>
    )

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Exámenes" value={exams.length} hint="realizados" />
        <Stat label="Media" value={average === null ? '—' : average.toLocaleString('es-ES', { maximumFractionDigits: 1 })} hint="sobre 10" />
        <Stat label="Último" value={exams.at(-1)?.score.toLocaleString('es-ES') ?? '—'} hint={exams.at(-1) ? fmtDay(exams.at(-1)!.taken_on) : '—'} />
        <Stat label="Fallos a repasar" value={new Set(exams.flatMap((e) => e.failures)).size} hint="entran en el examen inteligente" />
      </div>

      <Card title="Configurar examen">
        <div className="space-y-4">
          <div>
            <span className="label">Capítulos</span>
            <div className="flex flex-wrap gap-1.5">
              <Chip on={!chapters.length} onClick={() => setChapters([])}>
                Todos (acumulado)
              </Chip>
              {course.chapters.map((c) => (
                <Chip key={c.code} on={chapters.includes(c.code)} title={c.title} onClick={() => setChapters(chapters.includes(c.code) ? chapters.filter((x) => x !== c.code) : [...chapters, c.code])}>
                  {c.code.replace('Cap', 'Cap. ')}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <span className="label">Nivel MCER</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {LEVELS.map((l) => (
                <Chip key={l} on={mode === 'exact' ? levels.includes(l) : chosenLevels.includes(l)} onClick={() => setLevels(mode === 'cumulative' ? [l] : levels.includes(l) ? (levels.length > 1 ? levels.filter((x) => x !== l) : levels) : [...levels, l])}>
                  [{l}]
                </Chip>
              ))}
              <Segmented value={mode} onChange={setMode} className="ml-1" options={[{ value: 'exact', label: 'Exacto' }, { value: 'cumulative', label: 'Acumulado hasta' }]} />
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            <div>
              <span className="label">Enfoque</span>
              <Segmented value={focus} onChange={setFocus} options={[{ value: 'grammar', label: 'Solo gramática' }, { value: 'vocab', label: 'Solo vocabulario' }, { value: 'mixed', label: 'Mixto' }]} />
            </div>
            <div>
              <span className="label">Longitud</span>
              <Segmented value={String(length)} onChange={(v) => setLength(Number(v))} options={[{ value: '10', label: '10' }, { value: '20', label: '20' }, { value: '30', label: '30' }]} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => start(false)}>
              <ListChecks className="size-4" /> Generar examen
            </Button>
            <Button onClick={() => start(true)}>
              <BrainCircuit className="size-4" /> Examen inteligente de repaso
            </Button>
          </div>
          <p className="text-xs text-muted">El examen inteligente prioriza los apartados que has marcado como estudiados, los mazos importados en Quizlet, tu vocabulario extra y las preguntas que fallaste antes. Tipos de pregunta: completar (cloze), transformación, corrección de errores y falsos amigos, opción múltiple y vocabulario activo con artículo.</p>
        </div>
      </Card>

      {points.length >= 2 && (
        <Card title="Evolución de las notas">
          <LineChart points={points} format={(y) => y.toLocaleString('es-ES', { maximumFractionDigits: 1 })} reference={{ y: 5, label: 'Aprobado' }} label="Notas de los exámenes" />
        </Card>
      )}

      <Card title="Historial">
        {exams.length === 0 ? (
          <Empty>Aún no has hecho ningún examen.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {[...exams].reverse().map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{e.title}</span>
                  <span className="num block text-[11px] text-muted">
                    {fmtDay(e.taken_on)} · {e.correct}/{e.total} correctas
                  </span>
                </span>
                <span className={cx('num grid size-10 place-items-center rounded-lg border text-sm font-bold', e.score >= 5 ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300' : 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-300')}>{e.score.toLocaleString('es-ES')}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

const Chip = ({ on, onClick, children, title }: { on: boolean; onClick: () => void; children: React.ReactNode; title?: string }) => (
  <button type="button" aria-pressed={on} title={title} onClick={onClick} className={cx('min-h-9 rounded-lg border px-2.5 text-xs font-semibold transition', on ? 'border-accent bg-accent/10' : 'border-line bg-surface-2 text-muted hover:text-fg')}>
    {children}
  </button>
)

function QuestionItem({ n, q, value, onChange, checked }: { n: number; q: Question; value: string; onChange: (v: string) => void; checked: boolean }) {
  const ok = checked && isCorrect(q, value)
  return (
    <li className={cx('rounded-lg border p-3', !checked ? 'border-line bg-surface-2' : ok ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-rose-500/40 bg-rose-500/5')}>
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
        <span className="num font-semibold text-fg">{n}.</span>
        {q.level && <LevelTag level={q.level} />}
        <span>{q.chapter.replace('Cap', 'Cap. ')}</span>
        <span>· {QUESTION_LABELS[q.kind]}</span>
      </div>
      <p className="mt-1.5 text-sm font-medium">{q.prompt}</p>
      {q.options ? (
        <div className="mt-2 flex flex-wrap gap-1.5" role="radiogroup">
          {q.options.map((o) => (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={value === o}
              disabled={checked}
              onClick={() => onChange(o)}
              className={cx('min-h-9 rounded-lg border px-3 text-sm transition', value === o ? 'border-accent bg-accent/10 font-semibold' : 'border-line bg-surface hover:border-line-strong', checked && q.answers.includes(o) && 'border-emerald-500 bg-emerald-500/10')}
            >
              {o}
            </button>
          ))}
        </div>
      ) : (
        <input className="field mt-2" value={value} disabled={checked} onChange={(e) => onChange(e.target.value)} placeholder={q.kind === 'cloze' ? (q.prompt.split('___').length > 2 ? 'Palabras de los huecos, en orden y separadas por un espacio' : 'Lo que va en el hueco') : q.kind === 'vocab' ? 'Término con artículo' : 'Frase corregida / transformada'} aria-label={`Respuesta ${n}`} autoComplete="off" autoCapitalize="off" spellCheck={false} />
      )}
      {checked && (
        <div className="mt-2 flex items-start gap-2 text-sm">
          {ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />}
          <span>
            {!ok && (
              <span className="block">
                Respuesta correcta: <strong>{q.answers[0]}</strong>
              </span>
            )}
            <span className="block text-muted">{q.explanation}</span>
          </span>
        </div>
      )}
    </li>
  )
}

function ResultSummary({ result, course }: { result: ExamResult; course: Course }) {
  return (
    <div className="mb-3 grid grid-cols-1 gap-3 rounded-lg border border-line bg-surface-2 p-3 sm:grid-cols-3">
      <div>
        <span className="eyebrow block">Nota</span>
        <span className={cx('num text-3xl font-bold', result.score >= 5 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400')}>{result.score.toLocaleString('es-ES')}</span>
        <span className="text-sm text-muted"> / 10 · {result.correct}/{result.total}</span>
      </div>
      <div>
        <span className="eyebrow mb-1 block">Por capítulo</span>
        <ul className="space-y-0.5 text-xs">
          {Object.entries(result.byChapter).map(([c, t]) => (
            <li key={c} className="flex justify-between gap-2">
              <span className="truncate">{c.replace('Cap', 'Cap. ')} · {course.chapters.find((x) => x.code === c)?.title}</span>
              <span className="num shrink-0">
                {t.correct}/{t.total}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <span className="eyebrow mb-1 block">Por tipo</span>
        <ul className="space-y-0.5 text-xs">
          {(Object.entries(result.byKind) as [QuestionKind, { total: number; correct: number }][]).map(([k, t]) => (
            <li key={k} className="flex justify-between gap-2">
              <span>{QUESTION_LABELS[k]}</span>
              <span className="num">
                {t.correct}/{t.total}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

