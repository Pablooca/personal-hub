import { useCallback, useMemo, useState } from 'react'
import { BookOpen, GraduationCap, ListChecks, Loader2, PenLine } from 'lucide-react'
import { PageHeader } from '../../components/Shell'
import { Card, ProgressBar, Segmented, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import { LANGUAGE_MINIMUM, fmtMinutes, weekStartKey } from '../../lib/dailyPlan'
import { LANGUAGE_FLAGS, LANGUAGE_NAMES, PHASES, STATUS_LABELS, courseProgress, parseKey, type Chapter, type Course, type WritingPrompt } from '../../lib/languages'
import { LANGUAGE_STATUSES, type LanguageId, type LanguageStatus } from '../../lib/types'
import { useData } from '../../state/data'
import { useFocusTarget } from '../../state/nav'
import { lessonStates, useCourses, usePlannerActions, useReplanLanguages } from '../../state/usePlanner'
import { Exams } from './Exams'
import { LevelTag, useLanguageState, useWeeklyQuota } from './parts'
import { Syllabus } from './Syllabus'
import { Workshop, type Draft } from './Workshop'

type Tab = 'syllabus' | 'workshop' | 'exams'

export function LanguagesView() {
  const courses = useCourses()
  const { settings, status } = useLanguageState(null)
  const [lang, setLang] = useState<LanguageId>(() => (status.de !== 'waiting' ? 'de' : status.fr !== 'waiting' ? 'fr' : 'it'))
  const [tab, setTab] = useState<Tab>('syllabus')
  const [focus, setFocus] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const { saveSettings } = usePlannerActions()
  const replan = useReplanLanguages()
  const monday = weekStartKey(toDateKey(new Date()))

  // From the plan: "de-Cap03-B1#grammar", "de-Cap03-B1#writing", "de-exam#test".
  useFocusTarget(['lesson'], (t) => {
    const [key, task] = t.id.split('#')
    const { language } = parseKey(key)
    setLang(language)
    if (task === 'test' || task === 'review' || key.endsWith('-exam')) setTab('exams')
    else if (task === 'writing') setTab('workshop')
    else {
      setTab('syllabus')
      setFocus(key)
    }
  })

  const course = courses?.find((c) => c.language === lang) ?? null
  const onWrite = useCallback((chapter: Chapter, prompt: WritingPrompt) => {
    setDraft({ chapter, prompt })
    setTab('workshop')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])
  const clearDraft = useCallback(() => setDraft(null), [])

  async function choosePhase(n: number) {
    await replan(monday)
    await saveSettings({ language_phase: n, language_status: {} })
  }
  async function chooseStatus(l: LanguageId, s: LanguageStatus) {
    await replan(monday)
    await saveSettings({ language_status: { ...settings.language_status, [l]: s } })
  }

  const phase = PHASES.find((p) => p.n === settings.language_phase) ?? PHASES[0]

  return (
    <>
      <PageHeader eyebrow={phase.title} title="Idiomas" />

      <Card title="Progresión escalonada anti-interferencia">
        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          {PHASES.map((p) => (
            <button key={p.n} type="button" aria-pressed={p.n === phase.n} onClick={() => void choosePhase(p.n)} className={cx('rounded-lg border p-3 text-left transition', p.n === phase.n ? 'border-accent bg-accent/10' : 'border-line bg-surface-2 hover:border-line-strong')}>
              <span className="block text-sm font-semibold">{p.title}</span>
              <span className="mt-1 block text-xs text-muted">{p.detail}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">Al cambiar de fase o de estado se regeneran los bloques de idiomas pendientes de esta semana en el Plan Diario.</p>
      </Card>

      {!courses ? (
        <div className="grid h-40 place-items-center text-muted" role="status" aria-label="Cargando temario">
          <Loader2 className="size-5 animate-spin" />
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
            {courses.map((c) => (
              <LanguageCard key={c.language} course={c} selected={c.language === lang} status={status[c.language]} onSelect={() => setLang(c.language)} onStatus={(s) => void chooseStatus(c.language, s)} />
            ))}
          </div>

          {course && (
            <section className="mt-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">
                  {LANGUAGE_FLAGS[course.language]} {course.name}
                  <span className="ml-2 text-xs font-normal text-muted">{course.reference}</span>
                </h2>
                <Segmented
                  value={tab}
                  onChange={setTab}
                  options={[
                    { value: 'syllabus', label: 'Temario' },
                    { value: 'workshop', label: 'Taller de redacciones' },
                    { value: 'exams', label: 'Exámenes' },
                  ]}
                />
              </div>
              {tab === 'syllabus' && <Syllabus course={course} focus={focus} onWrite={onWrite} />}
              {tab === 'workshop' && <Workshop course={course} draft={draft} onDraftUsed={clearDraft} />}
              {tab === 'exams' && <Exams course={course} />}
            </section>
          )}
        </>
      )}
    </>
  )
}

function LanguageCard({ course, selected, status, onSelect, onStatus }: { course: Course; selected: boolean; status: LanguageStatus; onSelect: () => void; onStatus: (s: LanguageStatus) => void }) {
  const { data } = useData()
  const quota = useWeeklyQuota(course.language)
  const p = useMemo(() => courseProgress(course, lessonStates(data), data.language_writings.filter((w) => w.language === course.language)), [course, data])
  const exams = data.language_exams.filter((e) => e.language === course.language)
  const examAvg = exams.length ? exams.reduce((a, e) => a + e.score, 0) / exams.length : null
  return (
    <div className={cx('card p-4 transition', selected && 'ring-2 ring-accent')}>
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={onSelect} className="text-left">
          <span className="text-base font-semibold">
            {LANGUAGE_FLAGS[course.language]} {LANGUAGE_NAMES[course.language]}
          </span>
          <span className="block text-xs text-muted">
            {p.reached ? `Último nivel trabajado: ${p.reached}` : 'Sin empezar'} · {p.sectionsDone}/{p.sections} apartados
          </span>
        </button>
        <select className={cx('field h-9 w-auto py-0 text-xs font-semibold', status === 'active' ? 'text-emerald-700 dark:text-emerald-400' : status === 'maintenance' ? 'text-sky-700 dark:text-sky-400' : 'text-muted')} aria-label={`Estado de ${LANGUAGE_NAMES[course.language]}`} value={status} onChange={(e) => onStatus(e.target.value as LanguageStatus)}>
          {LANGUAGE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      <ul className="mt-3 space-y-1.5">
        {p.levels.map((l) => (
          <li key={l.level} className="flex items-center gap-2">
            <LevelTag level={l.level} />
            <ProgressBar value={l.percent} label={`Progreso ${l.level}`} />
            <span className="num w-12 shrink-0 text-right text-[11px] text-muted">
              {l.done}/{l.sections}
            </span>
          </li>
        ))}
      </ul>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-lg bg-surface-2 p-2">
          <dt className="text-muted">
            <BookOpen className="mx-auto mb-0.5 size-3.5" />
            Mazos
          </dt>
          <dd className="num font-semibold">
            {p.decksDone}/{p.decks}
          </dd>
        </div>
        <div className="rounded-lg bg-surface-2 p-2">
          <dt className="text-muted">
            <PenLine className="mx-auto mb-0.5 size-3.5" />
            Redacciones
          </dt>
          <dd className="num font-semibold">
            {p.writings}
            {p.average !== null ? ` · ${p.average.toLocaleString('es-ES')}` : ''}
          </dd>
        </div>
        <div className="rounded-lg bg-surface-2 p-2">
          <dt className="text-muted">
            <ListChecks className="mx-auto mb-0.5 size-3.5" />
            Exámenes
          </dt>
          <dd className="num font-semibold">
            {exams.length}
            {examAvg !== null ? ` · ${examAvg.toLocaleString('es-ES', { maximumFractionDigits: 1 })}` : ''}
          </dd>
        </div>
      </dl>

      {status !== 'waiting' && (
        <div className="mt-3 rounded-lg border border-line p-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-medium">
              <GraduationCap className="size-3.5" /> Cuota de esta semana
            </span>
            <span className="num text-muted">
              {fmtMinutes(quota.done)} / {fmtMinutes(quota.planned)}
            </span>
          </div>
          <ProgressBar className="mt-1.5" value={quota.planned ? (quota.done / quota.planned) * 100 : 0} label="Cuota semanal" />
          <p className="mt-1.5 text-muted">
            Mínimo garantizado: vocabulario {quota.decks >= 1 ? '✓' : `0/1 (${LANGUAGE_MINIMUM.vocab} min)`} · redacción {quota.writings >= 1 ? '✓' : `0/1 (${LANGUAGE_MINIMUM.writing} min)`}
            {quota.left > 0 && ` · quedan ${fmtMinutes(quota.left)}`}
          </p>
        </div>
      )}
    </div>
  )
}
