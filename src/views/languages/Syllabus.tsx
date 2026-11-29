import { useEffect, useState } from 'react'
import { ChevronDown, PenLine } from 'lucide-react'
import { Button, ProgressBar, cx } from '../../components/ui'
import { LEVELS, chapterOf, deckKey, sectionKey, type Chapter, type Course, type Level, type WritingPrompt } from '../../lib/languages'
import { usePlannerActions } from '../../state/usePlanner'
import { LevelTag, DeckView, SheetView, useLanguageState } from './parts'

/** The reference grammar of one language: 10 chapters, sections by level, decks and writings. */
export function Syllabus({ course, focus, onWrite }: { course: Course; focus: string | null; onWrite: (chapter: Chapter, prompt: WritingPrompt) => void }) {
  const { state, extra } = useLanguageState(course)
  const { setLesson } = usePlannerActions()
  const [open, setOpen] = useState<string | null>(null)
  const [level, setLevel] = useState<Level | 'all'>('all')

  // Opened from the plan ("Ver tema"): unfold that chapter and scroll to the section.
  useEffect(() => {
    if (!focus) return
    const ch = chapterOf(focus).split('-')[1]
    setOpen(ch)
    setLevel('all')
    const t = setTimeout(() => document.getElementById(`k-${focus}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120)
    return () => clearTimeout(t)
  }, [focus])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por nivel">
        <span className="mr-1 text-xs text-muted">Nivel:</span>
        {(['all', ...LEVELS] as const).map((l) => (
          <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)} className={cx('min-h-8 rounded-lg border px-2.5 text-xs font-semibold transition', level === l ? 'border-accent bg-accent/10' : 'border-line bg-surface-2 text-muted hover:text-fg')}>
            {l === 'all' ? 'Todos' : `[${l}]`}
          </button>
        ))}
      </div>

      {course.chapters.map((c) => {
        const sections = c.sections.filter((s) => level === 'all' || s.level === level)
        const done = c.sections.filter((s) => state(sectionKey(course.language, c.code, s.part)).grammar).length
        const isOpen = open === c.code
        return (
          <section key={c.code} className="card overflow-hidden">
            <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : c.code)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-2">
              <span className="num w-14 shrink-0 text-xs font-semibold text-muted">{c.code.replace('Cap', 'Cap. ')}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{c.title}</span>
                <span className="mt-1 flex items-center gap-2">
                  <ProgressBar className="max-w-48" value={(done / c.sections.length) * 100} label={`Progreso de ${c.title}`} />
                  <span className="num text-[11px] text-muted">
                    {done}/{c.sections.length} apartados
                  </span>
                </span>
              </span>
              <span className="hidden shrink-0 gap-1 sm:flex">
                {LEVELS.map((l) => {
                  const of = c.sections.filter((s) => s.level === l)
                  const all = of.length > 0 && of.every((s) => state(sectionKey(course.language, c.code, s.part)).grammar)
                  return <LevelTag key={l} level={l} className={all ? '' : 'opacity-40'} />
                })}
              </span>
              <ChevronDown className={cx('size-4 shrink-0 text-faint transition', isOpen && 'rotate-180')} />
            </button>

            {isOpen && (
              <div className="space-y-4 border-t border-line bg-surface-2/40 p-3 sm:p-4">
                <p className="text-sm text-muted">{c.goal}</p>
                {sections.length === 0 && <p className="text-sm text-muted">Este capítulo no tiene apartados de ese nivel.</p>}
                {sections.map((s) => {
                  const key = sectionKey(course.language, c.code, s.part)
                  return (
                    <div key={s.part} id={`k-${key}`} className="scroll-mt-20">
                      <SheetView section={s} done={state(key).grammar} onDone={(v) => void setLesson(course.language, key, 'grammar', v)} />
                    </div>
                  )
                })}

                <h4 className="eyebrow pt-2">Vocabulario del capítulo</h4>
                {c.decks.map((d) => {
                  const key = deckKey(course.language, c.code, d.code)
                  return (
                    <div key={d.code} id={`k-${key}`} className="scroll-mt-20">
                      <DeckView language={course.language} deckKey={key} title={`${d.code} · ${d.theme}`} deck={d} extra={extra.get(key) ?? []} imported={state(key).vocab} onImported={(v) => void setLesson(course.language, key, 'vocab', v)} />
                    </div>
                  )
                })}

                <h4 className="eyebrow pt-2">Redacciones propuestas</h4>
                <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                  {c.writings
                    .filter((p) => level === 'all' || p.level === level)
                    .map((p, i) => (
                      <li key={i} className="rounded-lg border border-line bg-surface p-3">
                        <div className="flex items-start gap-2">
                          <LevelTag level={p.level} />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold">{p.title}</div>
                            <p className="mt-1 text-xs text-muted">{p.prompt}</p>
                            <p className="num mt-1 text-[11px] text-muted">
                              {p.words[0]}–{p.words[1]} palabras · {p.structures.join(' · ')}
                            </p>
                          </div>
                        </div>
                        <Button size="sm" className="mt-2" onClick={() => onWrite(c, p)}>
                          <PenLine className="size-3.5" /> Redactar en el taller
                        </Button>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
