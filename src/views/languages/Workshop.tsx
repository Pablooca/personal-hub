import { useEffect, useMemo, useRef, useState } from 'react'
import { ClipboardCopy, FileText, PenLine, Trash2, Upload } from 'lucide-react'
import { LineChart } from '../../components/LineChart'
import { Button, Card, Empty, Field, Modal, Stat, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import { deleteFile, getFile, putFile } from '../../lib/blobStore'
import { fmtDay } from '../../lib/studyPlan'
import { fmtBytes } from '../../lib/studies'
import { LANGUAGE_NAMES, assignedWriting, countWords, parseKey, sectionKey, supportKey, type Chapter, type Course, type Level, type WritingPrompt } from '../../lib/languages'
import { uid } from '../../lib/format'
import type { LanguageWriting } from '../../lib/types'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'
import { useUnsavedChanges } from '../../state/unsaved'
import { DeckView, LevelTag, copyText, useLanguageState } from './parts'

const MAX_PDF = 25 * 1024 * 1024

export interface Draft {
  chapter: Chapter
  prompt: WritingPrompt
}

/** The writing the system assigns: the one of the next section's chapter and level. */
function useAssigned(course: Course): { chapter: Chapter; level: Level; prompt: WritingPrompt; alternatives: WritingPrompt[] } | null {
  const { progress } = useLanguageState(course)
  return useMemo(() => {
    const next = progress?.next
    if (!next) return null
    const a = assignedWriting(next.chapter, next.section.level)
    return a ? { chapter: next.chapter, level: next.section.level, ...a } : null
  }, [progress])
}

export function Workshop({ course, draft, onDraftUsed }: { course: Course; draft: Draft | null; onDraftUsed: () => void }) {
  const { writings, extra } = useLanguageState(course)
  const assigned = useAssigned(course)
  const [writing, setWriting] = useState<Draft | null>(null)
  const [editing, setEditing] = useState<LanguageWriting | null>(null)
  const [choice, setChoice] = useState(0)

  useEffect(() => {
    if (!draft) return
    setWriting(draft)
    onDraftUsed()
  }, [draft, onDraftUsed])

  const graded = writings.filter((w) => w.grade !== null)
  const average = graded.length ? graded.reduce((a, w) => a + (w.grade as number), 0) / graded.length : null
  const points = graded.map((w, i) => ({ x: i, y: w.grade as number, label: fmtDay(w.written_on), detail: w.title }))
  const options = assigned ? [assigned.prompt, ...assigned.alternatives] : []
  const shown = options[Math.min(choice, options.length - 1)]
  const support = writing ?? (assigned ? { chapter: assigned.chapter, prompt: shown } : null)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Redacciones" value={writings.length} hint={`${graded.length} corregidas`} />
        <Stat label="Nota media" value={average === null ? '—' : average.toLocaleString('es-ES', { maximumFractionDigits: 1 })} hint="escala 1–10" />
        <Stat label="Última nota" value={graded.at(-1)?.grade ?? '—'} hint={graded.at(-1) ? fmtDay(graded.at(-1)!.written_on) : 'sin corregir'} />
        <Stat label="Con PDF" value={writings.filter((w) => w.blob_id || w.storage_path).length} hint="guardados" />
      </div>

      {assigned && shown && !writing && (
        <Card
          title={
            <span className="flex flex-wrap items-center gap-2">
              <PenLine className="size-4 text-accent" /> Redacción asignada para tu nivel actual
              <LevelTag level={shown.level} />
              <span className="text-xs font-normal text-muted">
                {assigned.chapter.code.replace('Cap', 'Cap. ')} · {assigned.chapter.title}
              </span>
            </span>
          }
        >
          <PromptView prompt={shown} />
          {options.length > 1 && (
            <div className="mt-3">
              <span className="label">Otras propuestas del capítulo</span>
              <div className="flex flex-wrap gap-1.5">
                {options.map((p, i) => (
                  <button key={i} type="button" aria-pressed={i === choice} onClick={() => setChoice(i)} className={cx('min-h-9 rounded-lg border px-2.5 text-xs transition', i === choice ? 'border-accent bg-accent/10 font-semibold' : 'border-line bg-surface-2 text-muted hover:text-fg')}>
                    [{p.level}] {p.title}
                  </button>
                ))}
              </div>
            </div>
          )}
          <Button variant="primary" className="mt-3" onClick={() => setWriting({ chapter: assigned.chapter, prompt: shown })}>
            <PenLine className="size-4" /> Empezar esta redacción
          </Button>
        </Card>
      )}

      {writing && <WritingForm course={course} draft={writing} onClose={() => setWriting(null)} />}

      {support && (
        <DeckView language={course.language} deckKey={supportKey(course.language, support.chapter.code)} title={`Vocabulario de apoyo para redacción · ${support.chapter.code.replace('Cap', 'Cap. ')}`} deck={null} extra={extra.get(supportKey(course.language, support.chapter.code)) ?? []} />
      )}

      {points.length >= 2 && (
        <Card title="Evolución de la nota">
          <LineChart points={points} format={(y) => y.toLocaleString('es-ES', { maximumFractionDigits: 1 })} reference={{ y: 5, label: 'Aprobado' }} label="Notas de las redacciones" />
        </Card>
      )}

      <Card title={`Repositorio de redacciones · ${LANGUAGE_NAMES[course.language]}`}>
        {writings.length === 0 ? (
          <Empty icon={<FileText className="size-5" />}>Todavía no hay redacciones. Empieza por la asignada de esta semana.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {[...writings].reverse().map((w) => (
              <WritingRow key={w.id} w={w} onEdit={() => setEditing(w)} />
            ))}
          </ul>
        )}
      </Card>

      {editing && <EditWriting w={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function PromptView({ prompt }: { prompt: WritingPrompt }) {
  return (
    <div className="space-y-2 text-sm">
      <div className="font-semibold">{prompt.title}</div>
      <p className="leading-relaxed">{prompt.prompt}</p>
      <p className="num text-xs text-muted">Extensión recomendada: {prompt.words[0]}–{prompt.words[1]} palabras</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <span className="eyebrow mb-1 block">Puntos clave a cubrir</span>
          <ul className="list-disc space-y-0.5 pl-5">
            {prompt.points.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
        <div>
          <span className="eyebrow mb-1 block">Estructuras obligatorias</span>
          <ul className="list-disc space-y-0.5 pl-5">
            {prompt.structures.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

/** Text for asking for a correction (pasted into a chat with a teacher or an assistant). */
function correctionRequest(course: Course, d: Draft, text: string) {
  return [
    `Corrige esta redacción de ${LANGUAGE_NAMES[course.language].toLowerCase()} (nivel ${d.prompt.level}).`,
    `Enunciado: ${d.prompt.prompt}`,
    `Extensión pedida: ${d.prompt.words[0]}–${d.prompt.words[1]} palabras. Puntos: ${d.prompt.points.join('; ')}.`,
    `Estructuras obligatorias: ${d.prompt.structures.join('; ')}.`,
    'Marca cada error, explica la regla, propón una versión corregida, comprueba si he usado las estructuras obligatorias y pon una nota del 1 al 10.',
    '',
    text.trim(),
  ].join('\n')
}

/**
 * The PDF of a writing: on this device and in private storage, both under the writing's own id.
 * Trying again after a failed save reuses what is already there instead of leaving a second copy.
 */
function usePdf(id: string, before: string) {
  const { uploadPdf, removePdfs } = useData()
  const toast = useToast()
  const stored = useRef<{ file: File | null; path: string }>({ file: null, path: before })

  /** Returns its path in storage ('' when it is only on this device). */
  async function put(file: File): Promise<string> {
    const s = stored.current
    if (s.file !== file) {
      try {
        await putFile({ id, name: file.name, type: 'application/pdf', blob: file, saved_at: new Date().toISOString() })
      } catch (e) {
        toast('error', e instanceof Error ? e.message : 'No se ha podido guardar el PDF en este navegador')
      }
      if (s.path) await removePdfs([s.path])
      stored.current = { file, path: '' }
    }
    if (!stored.current.path) stored.current.path = await uploadPdf('languages', id, file)
    return stored.current.path
  }
  /** Nobody will point to it: take away what `put` left. */
  async function discard() {
    const s = stored.current
    if (!s.file) return
    stored.current = { file: null, path: '' }
    await deleteFile(id).catch(() => {})
    if (s.path) await removePdfs([s.path])
  }
  return { put, discard }
}

function WritingForm({ course, draft, onClose }: { course: Course; draft: Draft; onClose: () => void }) {
  const { create, savedMessage } = useData()
  const toast = useToast()
  const [id] = useState(uid)
  const pdf = usePdf(id, '')
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [grade, setGrade] = useState('')
  const [comments, setComments] = useState('')
  const [date, setDate] = useState(toDateKey(new Date()))
  const [busy, setBusy] = useState(false)
  const words = countWords(text)
  const [min, max] = draft.prompt.words
  const g = grade.trim() ? Number(grade.replace(',', '.')) : null
  const gradeOk = g === null || (Number.isFinite(g) && g >= 1 && g <= 10)
  const ok = (text.trim() || file) && gradeOk

  async function save() {
    if (!ok || busy) return
    setBusy(true)
    const storage_path = file ? await pdf.put(file) : ''
    const unit = sectionKey(course.language, draft.chapter.code, draft.prompt.level)
    const saved = await create('language_writings', {
      id,
      language: course.language,
      unit,
      title: draft.prompt.title.slice(0, 200),
      text: text.slice(0, 20000),
      words,
      grade: g,
      comments: comments.trim().slice(0, 10000),
      file_name: file?.name.slice(0, 255) ?? '',
      file_size: file?.size ?? 0,
      blob_id: file ? id : '',
      storage_path,
      written_on: date,
    })
    setBusy(false)
    // Not saved (already told): the form stays as it is, to try again.
    if (!saved) return
    toast('success', savedMessage(id, 'Redacción guardada'))
    onClose()
  }
  const leave = useUnsavedChanges(Boolean(text.trim() || file || grade.trim() || comments.trim()))
  const close = () =>
    leave(() => {
      onClose()
      void pdf.discard()
    })

  return (
    <Card
      title={
        <span className="flex flex-wrap items-center gap-2">
          <LevelTag level={draft.prompt.level} /> {draft.prompt.title}
        </span>
      }
      action={
        <Button size="sm" variant="ghost" disabled={busy} onClick={close}>
          Cerrar
        </Button>
      }
    >
      <PromptView prompt={draft.prompt} />
      <div className="mt-4 space-y-3">
        <Field label="Texto (opcional: pégalo para copiarlo y pedir corrección)">
          <textarea className="field min-h-48 font-[inherit] leading-relaxed" value={text} onChange={(e) => setText(e.target.value)} maxLength={20000} placeholder="Escribe o pega aquí tu redacción…" />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className={cx('num', words === 0 ? 'text-muted' : words < min || words > max ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400')}>
            {words} palabras (objetivo {min}–{max})
          </span>
          <Button
            size="sm"
            disabled={!text.trim()}
            onClick={async () => {
              const done = await copyText(correctionRequest(course, draft, text))
              toast(done ? 'success' : 'error', done ? 'Petición de corrección copiada' : 'No se ha podido copiar')
            }}
          >
            <ClipboardCopy className="size-3.5" /> Copiar para pedir corrección
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="PDF de la redacción o ejercicios">
            <label className="field flex cursor-pointer items-center gap-2 truncate">
              <Upload className="size-4 shrink-0 text-faint" />
              <span className="truncate">{file ? `${file.name} (${fmtBytes(file.size)})` : 'Elegir PDF…'}</span>
              <input
                type="file"
                accept="application/pdf"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null
                  if (f && (f.type !== 'application/pdf' || f.size > MAX_PDF)) {
                    toast('error', f.size > MAX_PDF ? 'El PDF supera 25 MB' : 'Solo se admiten archivos PDF')
                    return
                  }
                  setFile(f)
                }}
              />
            </label>
          </Field>
          <Field label="Nota (1–10, opcional)">
            <input className={cx('field num', !gradeOk && 'border-rose-500')} inputMode="decimal" value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="Tras la corrección" />
          </Field>
          <Field label="Fecha">
            <input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>
        <Field label="Comentarios de la corrección">
          <textarea className="field min-h-16" value={comments} onChange={(e) => setComments(e.target.value)} maxLength={10000} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" disabled={busy} onClick={close}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={!ok || busy} onClick={() => void save()}>
            {busy ? 'Guardando…' : 'Guardar redacción'}
          </Button>
        </div>
      </div>
    </Card>
  )
}

async function openPdf(w: LanguageWriting, signed: (path: string) => Promise<string | null>, fail: () => void) {
  // Open the tab first (Safari blocks pop-ups opened after an await).
  const tab = window.open('', '_blank')
  try {
    const f = w.blob_id ? await getFile(w.blob_id) : undefined
    const url = f ? URL.createObjectURL(f.blob) : w.storage_path ? await signed(w.storage_path) : null
    if (!url) throw new Error('missing')
    if (tab) tab.location.href = url
    else window.location.href = url
  } catch {
    tab?.close()
    fail()
  }
}

function WritingRow({ w, onEdit }: { w: LanguageWriting; onEdit: () => void }) {
  const { openStudyFile } = useData()
  const toast = useToast()
  const { part } = parseKey(w.unit)
  return (
    <li className="flex flex-wrap items-center gap-3 py-2.5">
      <LevelTag level={part.slice(0, 2) as Level} />
      <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-left">
        <span className="block truncate text-sm font-medium">{w.title}</span>
        <span className="num block text-[11px] text-muted">
          {fmtDay(w.written_on)} · {parseKey(w.unit).chapter.replace('Cap', 'Cap. ')} · {w.words} palabras{w.comments ? ' · con comentarios' : ''}
        </span>
      </button>
      {(w.blob_id || w.storage_path) && (
        <Button size="sm" variant="ghost" onClick={() => void openPdf(w, openStudyFile, () => toast('error', 'El PDF no está en este dispositivo ni en el servidor'))}>
          <FileText className="size-3.5" /> PDF
        </Button>
      )}
      <span className={cx('num grid size-9 place-items-center rounded-lg border text-sm font-bold', w.grade === null ? 'border-line text-faint' : w.grade >= 5 ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300' : 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-300')} title="Nota">
        {w.grade ?? '—'}
      </span>
    </li>
  )
}

function EditWriting({ w, onClose }: { w: LanguageWriting; onClose: () => void }) {
  const { update, remove, removePdfs, savedMessage } = useData()
  const toast = useToast()
  const pdf = usePdf(w.id, w.storage_path)
  const [busy, setBusy] = useState(false)
  const [grade, setGrade] = useState(w.grade === null ? '' : String(w.grade))
  const [comments, setComments] = useState(w.comments)
  const [text, setText] = useState(w.text)
  const [file, setFile] = useState<File | null>(null)
  const g = grade.trim() ? Number(grade.replace(',', '.')) : null
  const ok = g === null || (Number.isFinite(g) && g >= 1 && g <= 10)

  async function save() {
    if (!ok || busy) return
    setBusy(true)
    const patch: Partial<LanguageWriting> = { grade: g, comments: comments.trim(), text, words: countWords(text) }
    if (file) Object.assign(patch, { blob_id: w.id, file_name: file.name, file_size: file.size, storage_path: await pdf.put(file) })
    const saved = await update('language_writings', w.id, patch)
    setBusy(false)
    if (!saved) return
    toast('success', savedMessage(w.id, 'Redacción guardada'))
    onClose()
  }
  function close() {
    onClose()
    // A first PDF that never got saved; one that replaced another stays, the writing points to it.
    if (!w.blob_id && !w.storage_path) void pdf.discard()
  }
  async function destroy() {
    onClose()
    // Without its PDF there is nothing to undo; and if the writing can't be deleted it keeps it.
    const hasPdf = Boolean(w.blob_id || w.storage_path)
    if (!(await remove('language_writings', w.id, { silent: hasPdf })) || !hasPdf) return
    toast('success', savedMessage(w.id, 'Redacción eliminada'))
    try {
      if (w.blob_id) await deleteFile(w.blob_id)
    } catch {
      /* not on this device */
    }
    if (w.storage_path) await removePdfs([w.storage_path])
  }

  return (
    <Modal
      open
      onClose={close}
      title={w.title}
      footer={
        <>
          <Button variant="danger" className="mr-auto" onClick={() => void destroy()}>
            <Trash2 className="size-4" /> Eliminar
          </Button>
          <Button variant="ghost" disabled={busy} onClick={close}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={!ok || busy} onClick={() => void save()}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nota (1–10)">
            <input className={cx('field num', !ok && 'border-rose-500')} inputMode="decimal" value={grade} onChange={(e) => setGrade(e.target.value)} />
          </Field>
          <Field label={w.file_name ? `PDF: ${w.file_name}` : 'Adjuntar PDF'}>
            <label className="field flex cursor-pointer items-center gap-2 truncate">
              <Upload className="size-4 shrink-0 text-faint" />
              <span className="truncate">{file ? file.name : w.file_name ? 'Sustituir…' : 'Elegir PDF…'}</span>
              <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
          </Field>
        </div>
        <Field label="Comentarios de la corrección">
          <textarea className="field min-h-20" value={comments} onChange={(e) => setComments(e.target.value)} maxLength={10000} />
        </Field>
        <Field label={`Texto (${countWords(text)} palabras)`}>
          <textarea className="field min-h-40" value={text} onChange={(e) => setText(e.target.value)} maxLength={20000} />
        </Field>
      </div>
    </Modal>
  )
}
