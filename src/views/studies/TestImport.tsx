import { useRef, useState } from 'react'
import { AlertTriangle, FileUp, FolderUp } from 'lucide-react'
import { Button, Modal, cx } from '../../components/ui'
import { readPdfPages } from '../../lib/cdn'
import { LEVEL_LABELS } from '../../lib/studyPlan'
import { parseTest, pdfLines, planImport, usable, type ImportItem } from '../../lib/testImport'
import type { StudySubject } from '../../lib/types'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'

/** Upload test PDFs (or a whole folder): their questions go into the subject's tests, ready to sit in the web. */
export function TestImportModal({ subject, onClose }: { subject: StudySubject; onClose: () => void }) {
  const { data, create, createMany, update, removeMany } = useData()
  const toast = useToast()
  const [items, setItems] = useState<ImportItem[] | null>(null)
  const [progress, setProgress] = useState<[number, number] | null>(null)
  const [saving, setSaving] = useState(false)
  const filesInput = useRef<HTMLInputElement>(null)
  const folderInput = useRef<HTMLInputElement>(null)
  const tests = data.study_tests.filter((t) => t.subject_id === subject.id)
  const topics = data.study_topics.filter((t) => t.subject_id === subject.id)
  const ready = (items ?? []).filter((i) => !i.key.solutions && i.test.questions.some(usable))

  async function read(list: FileList | null) {
    const pdfs = [...(list ?? [])].filter((f) => /\.pdf$/i.test(f.name))
    if (!pdfs.length) return toast('error', 'No hay ningún PDF')
    const parsed: { name: string; test: ReturnType<typeof parseTest> }[] = []
    for (const [i, f] of pdfs.entries()) {
      setProgress([i + 1, pdfs.length])
      try {
        parsed.push({ name: f.name, test: parseTest(pdfLines(await readPdfPages(f))) })
      } catch {
        parsed.push({ name: f.name, test: { questions: [], solved: 0 } })
      }
    }
    setProgress(null)
    setItems(planImport(parsed, tests, topics, LEVEL_LABELS))
  }

  async function save() {
    setSaving(true)
    let position = Math.max(0, ...tests.map((t) => t.position))
    let questions = 0
    for (const it of ready) {
      const list = it.test.questions.filter((q) => usable(q) && q.prompt.trim())
      const choice = list.filter((q) => q.kind === 'choice').length
      let id = it.existing?.id
      if (id) await update('study_tests', id, { questions: choice || null })
      else {
        const t = await create('study_tests', {
          subject_id: subject.id, topic_id: it.kind === 'topic' ? it.topicId : null, position: ++position, name: it.name, kind: it.kind, level: it.key.level,
          questions: choice || null, minutes: null, path: '', score: null, best: null, attempts: 0, last_done: null, notes: '',
        })
        id = t?.id
      }
      if (!id) continue
      const old = data.study_questions.filter((q) => q.test_id === id).map((q) => q.id)
      if (old.length) await removeMany('study_questions', old, { silent: true })
      const rows = await createMany(
        'study_questions',
        list.map((q, i) => ({
          test_id: id!, position: i + 1, label: q.label.slice(0, 10), kind: q.kind, prompt: q.prompt.slice(0, 4000), options: q.options.map((o) => o.slice(0, 1000)),
          correct: q.correct, explanation: q.explanation.slice(0, 8000), points: q.points !== null && q.points <= 10 ? q.points : null,
        })),
      )
      questions += rows?.length ?? 0
    }
    setSaving(false)
    onClose()
    toast('success', `${ready.length} ${ready.length === 1 ? 'test importado' : 'tests importados'} · ${questions} preguntas`)
  }

  const folderProps = { webkitdirectory: '', directory: '' } as Record<string, string>
  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={`Importar tests · ${subject.code || subject.name}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={() => void save()} disabled={!ready.length || saving}>
            {saving ? 'Guardando…' : `Importar ${ready.length || ''}`}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-xs text-muted">
          Sube los PDF de los tests (o la carpeta entera). Las preguntas y las respuestas se sacan solas: si las soluciones van en otro PDF, súbelo también y se emparejan por el nombre («…_enunciado» y «…_solucion»). Si el test ya existe, sus preguntas se sustituyen; las notas e intentos se quedan.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => filesInput.current?.click()} disabled={!!progress || saving}>
            <FileUp className="size-3.5" /> Elegir PDFs
          </Button>
          <Button size="sm" onClick={() => folderInput.current?.click()} disabled={!!progress || saving}>
            <FolderUp className="size-3.5" /> Elegir carpeta
          </Button>
          <input ref={filesInput} type="file" accept="application/pdf,.pdf" multiple hidden onChange={(e) => void read(e.target.files)} />
          <input ref={folderInput} type="file" multiple hidden {...folderProps} onChange={(e) => void read(e.target.files)} />
        </div>
        {progress && (
          <p className="num text-sm text-muted">
            Leyendo {progress[0]} de {progress[1]}…
          </p>
        )}
        {items && !progress && (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {items.map((it) => {
              const qs = it.test.questions.filter(usable)
              const open = qs.filter((q) => q.kind === 'open').length
              const skip = it.key.solutions || !qs.length
              return (
                <li key={it.files.join('|')} className={cx('px-3 py-2', skip && 'opacity-60')}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="min-w-0 text-sm font-medium">{it.name}</span>
                    <span className="num text-[11px] text-muted">
                      {qs.length - open} preguntas{open ? ` + ${open} de desarrollo` : ''} · {it.existing ? 'test existente' : 'test nuevo'}
                    </span>
                  </div>
                  <div className="truncate text-[11px] text-faint">{it.files.join(' + ')}</div>
                  {it.warning && (
                    <div className="mt-0.5 flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400">
                      <AlertTriangle className="size-3 shrink-0" /> {it.warning}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Modal>
  )
}
