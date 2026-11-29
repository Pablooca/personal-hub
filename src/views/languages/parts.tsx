import { useMemo, useState } from 'react'
import { Check as CheckIcon, ClipboardCopy, Plus, Trash2 } from 'lucide-react'
import { Button, Check, Field, Modal, cx } from '../../components/ui'
import { LANGUAGE_NAMES, courseProgress, languageStatus, quizletText, type Course, type Deck, type Level, type Section, type VocabEntry } from '../../lib/languages'
import { settingsOf, weekStartKey } from '../../lib/dailyPlan'
import { toDateKey } from '../../lib/dates'
import { addDaysKey } from '../../lib/studyPlan'
import type { LanguageId } from '../../lib/types'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'
import { lessonStates } from '../../state/usePlanner'

export const LEVEL_STYLES: Record<Level, string> = {
  A1: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300',
  A2: 'border-teal-500/40 bg-teal-500/10 text-teal-800 dark:text-teal-300',
  B1: 'border-sky-500/40 bg-sky-500/10 text-sky-800 dark:text-sky-300',
  B2: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-800 dark:text-indigo-300',
  C1: 'border-fuchsia-500/40 bg-fuchsia-500/10 text-fuchsia-800 dark:text-fuchsia-300',
}

export const LevelTag = ({ level, className }: { level: Level; className?: string }) => (
  <span className={cx('num inline-flex h-5 shrink-0 items-center rounded border px-1.5 text-[11px] font-bold', LEVEL_STYLES[level], className)}>[{level}]</span>
)

/** Everything Idiomas needs about one language, read from the live dataset. */
export function useLanguageState(course: Course | null) {
  const { data } = useData()
  return useMemo(() => {
    const settings = settingsOf(data.planner_settings)
    const status = languageStatus(settings.language_phase, settings.language_status)
    const state = lessonStates(data)
    const writings = course ? data.language_writings.filter((w) => w.language === course.language).sort((a, b) => a.written_on.localeCompare(b.written_on) || a.created_at.localeCompare(b.created_at)) : []
    const extra = new Map<string, VocabEntry[]>()
    for (const v of data.language_vocab) if (!course || v.language === course.language) extra.set(v.deck, [...(extra.get(v.deck) ?? []), v])
    const progress = course ? courseProgress(course, state, writings) : null
    const exams = course ? data.language_exams.filter((e) => e.language === course.language).sort((a, b) => a.taken_on.localeCompare(b.taken_on) || a.created_at.localeCompare(b.created_at)) : []
    return { settings, status, state, writings, extra, progress, exams }
  }, [data, course])
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Older browsers / no permission: a hidden textarea.
    try {
      const t = document.createElement('textarea')
      t.value = text
      t.style.position = 'fixed'
      t.style.opacity = '0'
      document.body.appendChild(t)
      t.select()
      const ok = document.execCommand('copy')
      t.remove()
      return ok
    } catch {
      return false
    }
  }
}

// ------------------------------------------------------------------ grammar sheet
export function SheetView({ section, done, onDone }: { section: Section; done: boolean; onDone: (v: boolean) => void }) {
  return (
    <article className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <LevelTag level={section.level} />
            <h4 className="text-base font-semibold">{section.title}</h4>
          </div>
          <p className="mt-1.5 text-sm text-muted">{section.intro}</p>
        </div>
        <label className={cx('inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm', done ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300' : 'border-line bg-surface-2')}>
          <Check checked={done} onChange={onDone} label={`Marcar «${section.title}» como estudiado`} />
          {done ? 'Estudiado' : 'Marcar como estudiado'}
        </label>
      </header>

      <h5 className="eyebrow mt-4 mb-2">Reglas</h5>
      <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed marker:text-faint">
        {section.rules.map((r, i) => (
          <li key={i}>{r}</li>
        ))}
      </ol>

      {section.tables.map((t, i) => (
        <div key={i} className="mt-4">
          <h5 className="eyebrow mb-2">{t.title}</h5>
          <div className="-mx-1 overflow-x-auto px-1">
            <table className="w-full min-w-[420px] border-collapse text-sm">
              <thead>
                <tr>
                  {t.head.map((h, j) => (
                    <th key={j} className="border-b border-line-strong bg-surface-2 px-2.5 py-1.5 text-left text-xs font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.rows.map((r, j) => (
                  <tr key={j} className="border-b border-line last:border-0">
                    {r.map((c, k) => (
                      <td key={k} className={cx('px-2.5 py-1.5 align-top', k === 0 && 'font-medium')}>
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      <h5 className="eyebrow mt-4 mb-2">Ejemplos</h5>
      <ul className="space-y-1.5 text-sm">
        {section.examples.map(([a, b], i) => (
          <li key={i} className="rounded-lg bg-surface-2 px-3 py-2">
            <span className="block font-medium">{a}</span>
            <span className="block text-muted">{b}</span>
          </li>
        ))}
      </ul>

      <aside className="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3">
        <h5 className="mb-1.5 text-xs font-bold tracking-wide text-amber-900 uppercase dark:text-amber-200">Errores frecuentes / Trampas típicas</h5>
        <ul className="space-y-1 text-sm text-amber-950 dark:text-amber-100">
          {section.traps.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      </aside>
    </article>
  )
}

// ------------------------------------------------------------------ vocabulary deck
/** A deck (built-in cards + extra cards), Quizlet copy and the "imported" mark. */
export function DeckView({ language, deckKey, title, deck, extra, imported, onImported }: { language: LanguageId; deckKey: string; title: string; deck: Deck | null; extra: VocabEntry[]; imported?: boolean; onImported?: (v: boolean) => void }) {
  const toast = useToast()
  const { data, remove } = useData()
  const [adding, setAdding] = useState(false)
  const cards = [...(deck?.entries ?? []), ...extra]
  const extraRows = data.language_vocab.filter((v) => v.deck === deckKey)

  async function copy() {
    const ok = await copyText(quizletText(cards))
    toast(ok ? 'success' : 'error', ok ? `${cards.length} tarjetas copiadas: pégalas en Quizlet → Crear → Importar` : 'No se ha podido copiar al portapapeles')
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold">{title}</h4>
          <p className="text-xs text-muted">
            {deck ? `${deck.entries.length} términos base` : 'Mazo propio'}
            {extra.length ? ` + ${extra.length} extra` : ''} · {LANGUAGE_NAMES[language]}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="primary" onClick={() => void copy()} disabled={!cards.length}>
            <ClipboardCopy className="size-3.5" /> Copiar para Quizlet
          </Button>
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus className="size-3.5" /> Añadir vocabulario extra
          </Button>
        </div>
      </div>
      {onImported && (
        <label className={cx('mt-3 inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm', imported ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300' : 'border-line bg-surface-2')}>
          <Check checked={Boolean(imported)} onChange={onImported} label="Importado y estudiado en Quizlet" />
          {imported ? (
            <>
              <CheckIcon className="size-3.5" /> Importado y estudiado en Quizlet
            </>
          ) : (
            'Marcar como importado y estudiado en Quizlet'
          )}
        </label>
      )}
      {cards.length > 0 && (
        <div className="-mx-1 mt-3 max-h-96 overflow-auto px-1">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead className="sticky top-0 bg-surface">
              <tr className="text-left text-xs">
                <th className="border-b border-line-strong py-1.5 pr-2 font-semibold">Término</th>
                <th className="border-b border-line-strong py-1.5 pr-2 font-semibold">Plural / forma</th>
                <th className="border-b border-line-strong py-1.5 pr-2 font-semibold">Español</th>
                <th className="border-b border-line-strong py-1.5 pr-2 font-semibold">Ejemplo</th>
                <th className="w-8 border-b border-line-strong" />
              </tr>
            </thead>
            <tbody>
              {(deck?.entries ?? []).map((v, i) => (
                <tr key={`b${i}`} className="border-b border-line align-top">
                  <td className="py-1.5 pr-2 font-medium">{v.term}</td>
                  <td className="py-1.5 pr-2 text-muted">{v.form}</td>
                  <td className="py-1.5 pr-2">{v.es}</td>
                  <td className="py-1.5 pr-2 text-muted">{v.example}</td>
                  <td />
                </tr>
              ))}
              {extraRows.map((v) => (
                <tr key={v.id} className="border-b border-line bg-accent/5 align-top">
                  <td className="py-1.5 pr-2 font-medium">{v.term}</td>
                  <td className="py-1.5 pr-2 text-muted">{v.form}</td>
                  <td className="py-1.5 pr-2">{v.es}</td>
                  <td className="py-1.5 pr-2 text-muted">{v.example}</td>
                  <td className="py-1">
                    <button type="button" aria-label={`Quitar ${v.term}`} className="grid size-7 place-items-center rounded text-faint hover:bg-surface-2 hover:text-fg" onClick={() => void remove('language_vocab', v.id)}>
                      <Trash2 className="size-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {adding && <AddWordModal language={language} deck={deckKey} title={title} onClose={() => setAdding(false)} />}
    </div>
  )
}

function AddWordModal({ language, deck, title, onClose }: { language: LanguageId; deck: string; title: string; onClose: () => void }) {
  const { create } = useData()
  const toast = useToast()
  const [term, setTerm] = useState('')
  const [form, setForm] = useState('')
  const [es, setEs] = useState('')
  const [example, setExample] = useState('')
  const ok = term.trim() && es.trim()

  async function save(another: boolean) {
    if (!ok) return
    await create('language_vocab', { language, deck, term: term.trim().slice(0, 200), form: form.trim().slice(0, 200) || '—', es: es.trim().slice(0, 300), example: example.trim().slice(0, 500) })
    toast('success', `«${term.trim()}» añadida al mazo`)
    if (another) {
      setTerm('')
      setForm('')
      setEs('')
      setExample('')
    } else onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Añadir vocabulario extra · ${title}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={!ok} onClick={() => void save(true)}>
            Guardar y otra
          </Button>
          <Button variant="primary" disabled={!ok} onClick={() => void save(false)}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="Término (con artículo si es sustantivo)">
          <input className="field" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="der Zusammenhang · la conséquence · la sfida" maxLength={200} autoFocus />
        </Field>
        <Field label="Plural / forma irregular">
          <input className="field" value={form} onChange={(e) => setForm(e.target.value)} placeholder="die Zusammenhänge" maxLength={200} />
        </Field>
        <Field label="Traducción al español">
          <input className="field" value={es} onChange={(e) => setEs(e.target.value)} maxLength={300} />
        </Field>
        <Field label="Frase de ejemplo">
          <textarea className="field min-h-16" value={example} onChange={(e) => setExample(e.target.value)} maxLength={500} />
        </Field>
        <p className="text-xs text-muted">Se guarda en tus datos (y en la copia JSON) y entra automáticamente en «Copiar para Quizlet» y en los exámenes de vocabulario.</p>
      </div>
    </Modal>
  )
}

/** This week's share of one language: plan blocks, and the guaranteed minimum (1 deck + 1 writing). */
export function useWeeklyQuota(language: LanguageId) {
  const { data } = useData()
  return useMemo(() => {
    const today = toDateKey(new Date())
    const monday = weekStartKey(today)
    const sunday = addDaysKey(monday, 6)
    const blocks = data.daily_blocks.filter((b) => b.language === language && b.source === 'language' && b.date >= monday && b.date <= sunday)
    const planned = blocks.reduce((a, b) => a + b.minutes, 0)
    const done = blocks.filter((b) => b.is_done).reduce((a, b) => a + b.minutes, 0)
    const decks = data.language_progress.filter((p) => p.language === language && p.quizlet_done && p.completed_on && p.completed_on >= monday && p.completed_on <= sunday).length
    const writings = data.language_writings.filter((w) => w.language === language && w.written_on >= monday && w.written_on <= sunday).length
    return { planned, done, left: Math.max(0, planned - done), decks, writings, blocks: blocks.length, minimumOk: decks >= 1 && writings >= 1 }
  }, [data.daily_blocks, data.language_progress, data.language_writings, language])
}

