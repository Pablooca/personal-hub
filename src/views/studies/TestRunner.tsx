import { useEffect, useMemo, useRef, useState } from 'react'
import { Check as CheckIcon, ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react'
import { Button, Modal, Segmented, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import { fmtGrade } from '../../lib/studies'
import { recordScore } from '../../lib/studyPlan'
import { scoreAnswers, withOpenPart } from '../../lib/testImport'
import type { StudyAttempt, StudyQuestion, StudyTest } from '../../lib/types'
import { useData } from '../../state/data'

type Mode = 'exam' | 'study'
const LETTERS = 'abcdefghij'

/**
 * Sit a test in the web. Every answer is saved as it is given (an attempt left
 * halfway goes on where it was); finishing grades it, records the grade in the
 * test and ticks its task in the study plan.
 */
export function TestRunner({ test, onClose }: { test: StudyTest; onClose: () => void }) {
  const { data, create, update } = useData()
  const questions = useMemo(() => data.study_questions.filter((q) => q.test_id === test.id).sort((a, b) => a.position - b.position), [data.study_questions, test.id])
  const attempts = data.study_attempts.filter((a) => a.test_id === test.id).sort((a, b) => b.started_at.localeCompare(a.started_at))
  const [attemptId, setAttemptId] = useState<string | null>(() => attempts.find((a) => !a.finished_at)?.id ?? null)
  const attempt = attempts.find((a) => a.id === attemptId) ?? null
  const [mode, setMode] = useState<Mode>('exam')
  const [answers, setAnswers] = useState<Record<string, number>>(attempt?.answers ?? {})
  const [open, setOpen] = useState<StudyAttempt['open_answers']>(attempt?.open_answers ?? {})
  // Back to an attempt left halfway: on the first question still blank.
  const [i, setI] = useState(() => Math.max(0, questions.findIndex((q) => q.kind === 'choice' && attempt?.answers[q.label] === undefined)))
  const [onlyWrong, setOnlyWrong] = useState(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  /** The text waiting for that timer: closing saves it at once. */
  const unsent = useRef<(() => void) | null>(null)

  useEffect(
    () => () => {
      clearTimeout(saveTimer.current)
      unsent.current?.()
    },
    [],
  )

  async function start(m: Mode) {
    const row = await create('study_attempts', { test_id: test.id, started_at: new Date().toISOString(), finished_at: null, answers: {}, open_answers: {}, correct: null, total: null, score: null })
    if (!row) return
    setMode(m)
    setAnswers({})
    setOpen({})
    setI(0)
    setAttemptId(row.id)
  }

  function choose(q: StudyQuestion, k: number) {
    if (!attempt || attempt.finished_at) return
    if (mode === 'study' && answers[q.label] !== undefined) return
    const next = { ...answers, [q.label]: k }
    setAnswers(next)
    void update('study_attempts', attempt.id, { answers: next })
  }

  function write(q: StudyQuestion, patch: Partial<{ text: string; points: number | null }>) {
    if (!attempt) return
    const next = { ...open, [q.label]: { text: open[q.label]?.text ?? '', points: open[q.label]?.points ?? null, ...patch } }
    setOpen(next)
    clearTimeout(saveTimer.current)
    const send = () => {
      unsent.current = null
      void update('study_attempts', attempt.id, { open_answers: next })
    }
    unsent.current = send
    saveTimer.current = setTimeout(send, 600)
  }

  async function finish() {
    if (!attempt) return
    const blank = questions.filter((q) => q.kind === 'choice' && answers[q.label] === undefined).length
    if (blank && !window.confirm(`Te ${blank === 1 ? 'queda 1 pregunta' : `quedan ${blank} preguntas`} sin contestar (cuentan como fallo). ¿Terminar?`)) return
    clearTimeout(saveTimer.current)
    unsent.current = null
    const r = scoreAnswers(questions, answers)
    const today = toDateKey(new Date())
    await update('study_attempts', attempt.id, { answers, open_answers: open, finished_at: new Date().toISOString(), ...r })
    await update('study_tests', test.id, { ...recordScore(test, r.score, today), questions: r.total || test.questions })
    const task = data.study_plan_items.filter((x) => x.test_id === test.id && !x.is_done).sort((a, b) => a.date.localeCompare(b.date))[0]
    if (task) await update('study_plan_items', task.id, { is_done: true })
    setI(0)
  }

  // ------------------------------------------------------------ start screen
  if (!attempt) {
    const done = attempts.filter((a) => a.finished_at)
    return (
      <Modal open dirty={false} onClose={onClose} title={test.name}>
        <div className="space-y-4">
          <p className="text-sm">
            {questions.filter((q) => q.kind === 'choice').length} preguntas de opción múltiple
            {questions.some((q) => q.kind === 'open') && ` + ${questions.filter((q) => q.kind === 'open').length} de desarrollo`}. Una sola correcta; los fallos no restan. Cada respuesta se guarda al momento.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <Button variant="primary" onClick={() => void start('exam')}>
              Modo examen
            </Button>
            <Button onClick={() => void start('study')}>Modo estudio</Button>
          </div>
          <p className="text-[11px] text-muted">Examen: corriges al terminar. Estudio: ves al momento si has acertado y por qué.</p>
          {done.length > 0 && (
            <div>
              <div className="mb-1 text-[11px] font-medium text-muted">Intentos anteriores</div>
              <ul className="divide-y divide-line rounded-lg border border-line text-sm">
                {done.slice(0, 8).map((a) => (
                  <li key={a.id}>
                    <button type="button" className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-surface-2" onClick={() => { setAttemptId(a.id); setAnswers(a.answers); setOpen(a.open_answers) }}>
                      <span className="text-muted">{new Date(a.started_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      <span className="num">
                        {a.correct}/{a.total} · <strong>{fmtGrade(a.score)}</strong>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Modal>
    )
  }

  const finished = !!attempt.finished_at
  const result = scoreAnswers(questions, answers)
  const total = withOpenPart(result.score, questions, open)

  // ------------------------------------------------------------ results
  if (finished) {
    const shown = questions.filter((q) => !onlyWrong || (q.kind === 'choice' ? answers[q.label] !== q.correct : true))
    return (
      <Modal
        open
        full
        dirty={false}
        onClose={onClose}
        title={test.name}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAttemptId(null)}>
              Volver
            </Button>
            <Button variant="primary" onClick={() => void start('exam')}>
              <RotateCcw className="size-4" /> Repetir
            </Button>
          </>
        }
      >
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-line p-2">
              <div className="text-[11px] text-muted">Nota</div>
              <div className={cx('num text-2xl font-semibold', result.score >= 5 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400')}>{fmtGrade(result.score)}</div>
            </div>
            <div className="rounded-lg border border-line p-2">
              <div className="text-[11px] text-muted">Aciertos</div>
              <div className="num text-2xl font-semibold">
                {result.correct}
                <span className="text-base text-muted">/{result.total}</span>
              </div>
            </div>
            <div className="rounded-lg border border-line p-2">
              <div className="text-[11px] text-muted">{questions.some((q) => q.kind === 'open') ? 'Con la parte B' : 'Fallos'}</div>
              <div className="num text-2xl font-semibold">{questions.some((q) => q.kind === 'open') ? (total === null ? '—' : fmtGrade(total)) : result.total - result.correct}</div>
            </div>
          </div>
          {questions.some((q) => q.kind === 'open') && total === null && <p className="text-[11px] text-muted">Puntúa tú cada pregunta de desarrollo con su solución y saldrá la nota con la parte B.</p>}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)} /> Solo los fallos
          </label>
          <ol className="space-y-3">
            {shown.map((q) => (
              <QuestionBlock key={q.id} q={q} chosen={answers[q.label]} reveal open={open[q.label]} onWrite={(p) => write(q, p)} />
            ))}
          </ol>
        </div>
      </Modal>
    )
  }

  // ------------------------------------------------------------ sitting it
  const q = questions[i]
  const answered = questions.filter((x) => (x.kind === 'choice' ? answers[x.label] !== undefined : (open[x.label]?.text ?? '').trim())).length
  return (
    <Modal
      open
      full
      dirty={false}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          {test.name}
          <span className="num text-xs font-normal text-muted">
            {answered}/{questions.length}
          </span>
        </span>
      }
      footer={
        <>
          <Button variant="ghost" size="icon" aria-label="Pregunta anterior" disabled={i === 0} onClick={() => setI(i - 1)}>
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Pregunta siguiente" disabled={i >= questions.length - 1} onClick={() => setI(i + 1)}>
            <ChevronRight className="size-4" />
          </Button>
          <span className="mr-auto" />
          <Button variant="primary" onClick={() => void finish()}>
            Terminar y corregir
          </Button>
        </>
      }
    >
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Segmented value={mode} onChange={setMode} options={[{ value: 'exam', label: 'Examen' }, { value: 'study', label: 'Estudio' }]} />
          <span className="text-[11px] text-muted">Se guarda solo</span>
        </div>
        <nav className="flex flex-wrap gap-1" aria-label="Preguntas">
          {questions.map((x, k) => {
            const a = answers[x.label]
            const has = x.kind === 'choice' ? a !== undefined : !!(open[x.label]?.text ?? '').trim()
            const tone = mode === 'study' && x.kind === 'choice' && a !== undefined ? (a === x.correct ? 'border-emerald-500/50 bg-emerald-500/15' : 'border-rose-500/50 bg-rose-500/15') : has ? 'border-accent/50 bg-accent/15' : 'border-line'
            return (
              <button key={x.id} type="button" onClick={() => setI(k)} aria-current={k === i ? 'step' : undefined} className={cx('num h-7 min-w-7 rounded-md border px-1 text-[11px]', tone, k === i && 'ring-2 ring-accent')}>
                {x.label}
              </button>
            )
          })}
        </nav>
        {q && <QuestionBlock q={q} chosen={answers[q.label]} reveal={mode === 'study' && answers[q.label] !== undefined} open={open[q.label]} onChoose={(k) => { choose(q, k); if (mode === 'exam' && i < questions.length - 1) setTimeout(() => setI((n) => Math.min(n + 1, questions.length - 1)), 250) }} onWrite={(p) => write(q, p)} writing />}
      </div>
    </Modal>
  )
}

function QuestionBlock({
  q, chosen, reveal, open, onChoose, onWrite, writing,
}: {
  q: StudyQuestion
  chosen: number | undefined
  reveal: boolean
  open?: { text: string; points: number | null }
  onChoose?: (k: number) => void
  onWrite: (p: Partial<{ text: string; points: number | null }>) => void
  /** Sitting it (the open answer can be written); otherwise it is the review. */
  writing?: boolean
}) {
  return (
    <li className="list-none rounded-xl border border-line p-3">
      <p className="text-sm font-medium">
        <span className="num mr-1.5 text-muted">{q.label}.</span>
        {q.prompt}
        {q.kind === 'open' && q.points !== null && <span className="ml-1 text-xs font-normal text-muted">({String(q.points).replace('.', ',')} p.)</span>}
      </p>
      {q.kind === 'choice' ? (
        <div className="mt-2 space-y-1.5">
          {q.options.map((o, k) => {
            const right = reveal && k === q.correct
            const wrong = reveal && k === chosen && k !== q.correct
            return (
              <button
                key={k}
                type="button"
                disabled={!onChoose}
                onClick={() => onChoose?.(k)}
                className={cx(
                  'flex w-full items-start gap-2 rounded-lg border px-3 py-2 text-left text-sm transition disabled:cursor-default',
                  right ? 'border-emerald-500/50 bg-emerald-500/10' : wrong ? 'border-rose-500/50 bg-rose-500/10' : k === chosen ? 'border-accent bg-accent/10' : 'border-line hover:border-line-strong',
                )}
              >
                <span className="num w-4 shrink-0 font-medium text-muted">{LETTERS[k]})</span>
                <span className="min-w-0 flex-1">{o}</span>
                {right && <CheckIcon className="mt-0.5 size-4 shrink-0 text-emerald-600" />}
                {wrong && <X className="mt-0.5 size-4 shrink-0 text-rose-600" />}
              </button>
            )
          })}
          {reveal && chosen === undefined && <p className="text-xs text-rose-700 dark:text-rose-400">Sin contestar.</p>}
          {reveal && q.explanation && <p className="rounded-md bg-surface-2 px-2.5 py-1.5 text-xs text-muted">{q.explanation}</p>}
        </div>
      ) : (
        <div className="mt-2 space-y-2">
          {writing ? (
            <textarea className="field min-h-28 text-sm" value={open?.text ?? ''} onChange={(e) => onWrite({ text: e.target.value })} placeholder="Tu respuesta (opcional: también puedes hacerla en papel)" maxLength={6000} />
          ) : (
            open?.text && <p className="rounded-md border border-line px-2.5 py-1.5 text-sm whitespace-pre-line">{open.text}</p>
          )}
          {!writing && (
            <>
              <p className="rounded-md bg-surface-2 px-2.5 py-1.5 text-xs whitespace-pre-line text-muted">
                <strong className="text-fg">Solución:</strong> {q.explanation || '—'}
              </p>
              <label className="flex items-center gap-2 text-xs">
                Tu puntuación
                <input
                  className="field num h-8 w-20 text-sm"
                  inputMode="decimal"
                  defaultValue={open?.points ?? ''}
                  onChange={(e) => {
                    const v = e.target.value.trim().replace(',', '.')
                    const n = Number(v)
                    onWrite({ points: v === '' || !Number.isFinite(n) ? null : Math.max(0, Math.min(q.points ?? 10, n)) })
                  }}
                />
                <span className="text-muted">de {String(q.points ?? '—').replace('.', ',')}</span>
              </label>
            </>
          )}
        </div>
      )}
    </li>
  )
}
