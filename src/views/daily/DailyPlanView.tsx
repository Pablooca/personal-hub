import { useMemo, useState, type DragEvent } from 'react'
import { ChevronLeft, ChevronRight, GraduationCap, Languages, Plus, Settings2, Trash2, Wand2 } from 'lucide-react'
import { PageHeader } from '../../components/Shell'
import { Badge, Button, Card, Check, Empty, Field, Modal, ProgressBar, Segmented, Stat, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import {
  LANGUAGE_MINIMUM,
  MAX_WEEKLY_MINUTES,
  WEEKDAY_SHORT,
  fmtMinutes,
  loadByDay,
  totals,
  weekStartKey,
  weekdayIndex,
  type PlanEntry,
  type Settings,
} from '../../lib/dailyPlan'
import { LANGUAGE_FLAGS, LANGUAGE_NAMES } from '../../lib/languages'
import { addDaysKey, fmtDay, fmtRange } from '../../lib/studyPlan'
import { LANGUAGES, type BlockTask, type LanguageId } from '../../lib/types'
import { useData } from '../../state/data'
import { useNav } from '../../state/nav'
import { usePlanner, usePlannerActions, useReplanLanguages, weekOf } from '../../state/usePlanner'
import { SourceBadge } from './parts'

const TASK_LABELS: Record<BlockTask, string> = { study: 'Estudio', review: 'Repaso', test: 'Test', mock: 'Simulacro', grammar: 'Gramática', vocab: 'Vocabulario', writing: 'Redacción', other: 'Otro' }

export function DailyPlanView() {
  const { data } = useData()
  const today = toDateKey(new Date())
  const { settings, week: current } = usePlanner(today)
  const [mode, setMode] = useState<'day' | 'week'>('day')
  const [offset, setOffset] = useState(0)
  const [day, setDay] = useState(today)
  const [editing, setEditing] = useState<PlanEntry | 'new' | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const replan = useReplanLanguages()

  const monday = addDaysKey(weekStartKey(today), offset * 7)
  const week = useMemo(() => (offset === 0 ? current : weekOf(data, settings, monday, today)), [offset, current, data, settings, monday, today])
  const shownDay = week.days.includes(day) ? day : week.days.includes(today) ? today : week.days[0]
  const dayList = week.list.filter((e) => e.date === shownDay)
  const t = totals(week.list)
  const td = totals(dayList)
  const master = totals(week.list.filter((e) => e.source === 'master'))
  const lang = totals(week.list.filter((e) => e.source === 'language'))

  function goWeek(n: number) {
    const next = offset + n
    setOffset(next)
    const m = addDaysKey(weekStartKey(today), next * 7)
    setDay(next === 0 ? today : m)
  }

  return (
    <>
      <PageHeader
        eyebrow={`Semana ${fmtRange(week.days[0], week.days[6])}`}
        title="Plan Diario"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <Button size="icon" variant="ghost" aria-label="Semana anterior" onClick={() => goWeek(-1)}>
                <ChevronLeft className="size-4" />
              </Button>
              <Button size="sm" variant={offset === 0 ? 'secondary' : 'ghost'} onClick={() => goWeek(-offset)}>
                Hoy
              </Button>
              <Button size="icon" variant="ghost" aria-label="Semana siguiente" onClick={() => goWeek(1)}>
                <ChevronRight className="size-4" />
              </Button>
            </div>
            <Button size="sm" onClick={() => setShowSettings(true)}>
              <Settings2 className="size-3.5" /> Presupuesto
            </Button>
            <Button size="sm" variant="primary" onClick={() => setEditing('new')}>
              <Plus className="size-3.5" /> Bloque
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={shownDay === today ? 'Hoy' : fmtDay(shownDay)} value={`${fmtMinutes(td.done)}`} hint={`hechos · ${fmtMinutes(td.pending)} pendientes`} />
        <Stat
          label="Semana"
          value={`${fmtMinutes(t.spent)}`}
          hint={
            <span className="block">
              invertidos de {fmtMinutes(week.budget.total)} presupuestados
              <ProgressBar className="mt-1.5" value={Math.min(100, (t.spent / Math.max(1, week.budget.total)) * 100)} label="Tiempo invertido esta semana" />
            </span>
          }
        />
        <Stat label="Reparto" value={`${fmtMinutes(master.planned)} · ${fmtMinutes(lang.planned)}`} hint="Máster · Idiomas planificados" />
        <Stat
          label="Modo"
          value={week.exam.active ? 'Exámenes' : 'Normal'}
          tone={week.exam.active ? 'text-amber-700 dark:text-amber-400' : undefined}
          hint={week.exam.active ? `Idiomas al mínimo: ${LANGUAGE_MINIMUM.vocab} + ${LANGUAGE_MINIMUM.writing} min` : `Tope ${fmtMinutes(settings.max_daily_minutes)} al día`}
        />
      </div>

      {week.exam.active && week.exam.next && (
        <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-900 dark:text-amber-200">
          Hay examen del Máster cerca (<strong>{week.exam.next.name}</strong>): sus asignaturas van primero cada día y los idiomas se quedan en el mínimo garantizado (1 tema de vocabulario + 1 redacción corta).
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <Segmented value={mode} onChange={setMode} options={[{ value: 'day', label: 'Qué toca hoy' }, { value: 'week', label: 'Semana' }]} />
        {offset >= 0 && (
          <Button size="sm" variant="ghost" title="Vuelve a generar los bloques de idiomas pendientes de esta semana" onClick={() => void replan(monday)}>
            <Wand2 className="size-3.5" /> Regenerar idiomas
          </Button>
        )}
      </div>

      {mode === 'day' ? (
        <>
          <DayStrip days={week.days} today={today} selected={shownDay} load={loadByDay(week.list)} max={settings.max_daily_minutes} onSelect={setDay} list={week.list} />
          <Card className="mt-3" title={shownDay === today ? 'Qué toca hoy' : fmtDay(shownDay)} action={<span className="num text-xs text-muted">{fmtMinutes(td.planned)} planificados</span>}>
            {dayList.length === 0 ? (
              <Empty>Día libre. Añade un bloque si te apetece adelantar algo.</Empty>
            ) : (
              <ul className="space-y-2">
                {dayList.map((e) => (
                  <EntryRow key={e.key} e={e} days={week.days} today={today} examSubjects={week.exam.subjects} onEdit={() => setEditing(e)} />
                ))}
              </ul>
            )}
          </Card>
        </>
      ) : (
        <WeekGrid week={week} today={today} max={settings.max_daily_minutes} onEdit={setEditing} onAdd={(d) => { setDay(d); setEditing('new') }} />
      )}

      {editing && <BlockModal entry={editing === 'new' ? null : editing} defaultDay={shownDay} days={week.days} onClose={() => setEditing(null)} />}
      {showSettings && <SettingsModal settings={settings} onClose={() => setShowSettings(false)} />}
    </>
  )
}

// ------------------------------------------------------------------ day strip
function DayStrip({ days, today, selected, load, max, onSelect, list }: { days: string[]; today: string; selected: string; load: Map<string, number>; max: number; onSelect: (d: string) => void; list: PlanEntry[] }) {
  return (
    <div className="mt-3 grid grid-cols-7 gap-1" role="tablist" aria-label="Días de la semana">
      {days.map((d) => {
        const all = list.filter((e) => e.date === d)
        const left = load.get(d) ?? 0
        const doneAll = all.length > 0 && all.every((e) => e.done)
        return (
          <button
            key={d}
            type="button"
            role="tab"
            aria-selected={d === selected}
            onClick={() => onSelect(d)}
            className={cx('flex min-h-14 flex-col items-center justify-center rounded-lg border px-1 py-1.5 text-xs transition', d === selected ? 'border-accent bg-accent/10' : 'border-line bg-surface hover:border-line-strong', d < today && 'opacity-70')}
          >
            <span className={cx('font-medium', d === today && 'text-accent')}>{WEEKDAY_SHORT[weekdayIndex(d)]}</span>
            <span className="num text-[11px] text-muted">{d.slice(8)}</span>
            <span className={cx('num mt-0.5 text-[10px]', left > max ? 'text-amber-700 dark:text-amber-400' : doneAll ? 'text-emerald-600 dark:text-emerald-400' : 'text-faint')}>{doneAll ? '✓' : left ? `${left}′` : '—'}</span>
          </button>
        )
      })}
    </div>
  )
}

// ------------------------------------------------------------------ one block
function EntryRow({ e, days, today, examSubjects, onEdit }: { e: PlanEntry; days: string[]; today: string; examSubjects: Set<string>; onEdit: () => void }) {
  const { toggle, setSpent, move, removeBlock } = usePlannerActions()
  const { open } = useNav()
  const [spent, setSpentText] = useState(String(e.spent || ''))
  const exam = e.subject_id && examSubjects.has(e.subject_id)
  const nextMonday = addDaysKey(days[0], 7)
  const commitSpent = () => {
    const n = Number(spent.replace(',', '.'))
    if (Number.isFinite(n) && n !== e.spent) void setSpent(e, n)
  }
  return (
    <li className={cx('rounded-lg border border-l-[3px] border-line bg-surface-2 p-3', e.source === 'master' ? 'border-l-violet-500' : 'border-l-sky-500')}>
      <div className="flex items-start gap-3">
        <span className="pt-0.5">
          <Check checked={e.done} onChange={(v) => void toggle(e, v)} label={`Completar ${e.title}`} />
        </span>
        <button type="button" className="min-w-0 flex-1 text-left" onClick={onEdit}>
          <span className="flex flex-wrap items-center gap-1.5">
            <SourceBadge e={e} />
            <span className="text-[11px] text-muted">{TASK_LABELS[e.task]}</span>
            {exam && <Badge className="border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300">Examen próximo</Badge>}
          </span>
          <span className={cx('mt-1 block text-sm font-medium', e.done && 'text-faint line-through')}>
            {e.title} <span className="num font-normal text-muted">({fmtMinutes(e.minutes)})</span>
          </span>
          {e.detail && <span className="mt-0.5 block text-xs whitespace-pre-line text-muted">{e.detail}</span>}
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 pl-[30px]">
        <label className="flex items-center gap-1.5 text-xs text-muted">
          Tiempo real
          <input
            className="field num h-8 w-16 px-2 text-xs"
            inputMode="numeric"
            aria-label={`Minutos reales de ${e.title}`}
            value={spent}
            placeholder="0"
            onChange={(ev) => setSpentText(ev.target.value)}
            onBlur={commitSpent}
            onKeyDown={(ev) => ev.key === 'Enter' && commitSpent()}
          />
          min
        </label>
        {[15, 30].map((n) => (
          <Button
            key={n}
            size="sm"
            variant="ghost"
            onClick={() => {
              const v = (Number(spent) || 0) + n
              setSpentText(String(v))
              void setSpent(e, v)
            }}
          >
            +{n}
          </Button>
        ))}
        <select
          className="field h-8 w-auto py-0 text-xs"
          aria-label={`Mover ${e.title}`}
          value=""
          onChange={(ev) => ev.target.value && void move(e, ev.target.value)}
        >
          <option value="">Mover a…</option>
          {days
            .filter((d) => d !== e.date && d >= today)
            .map((d) => (
              <option key={d} value={d}>
                {fmtDay(d)}
              </option>
            ))}
          <option value={nextMonday}>Semana siguiente</option>
        </select>
        {e.item && (
          <Button size="sm" variant="ghost" onClick={() => open({ kind: 'plan', id: e.item!.plan_id })}>
            <GraduationCap className="size-3.5" /> Plan
          </Button>
        )}
        {e.language && (
          <Button size="sm" variant="ghost" onClick={() => open({ kind: 'lesson', id: `${e.lesson}#${e.task}` })}>
            <Languages className="size-3.5" /> {e.task === 'writing' ? 'Ir al taller' : e.task === 'test' || e.task === 'review' ? 'Ir a exámenes' : 'Ver en Idiomas'}
          </Button>
        )}
        {!e.item && (
          <Button size="sm" variant="danger" aria-label={`Quitar ${e.title}`} className="ml-auto" onClick={() => void removeBlock(e)}>
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </div>
    </li>
  )
}

// ------------------------------------------------------------------ week grid
function WeekGrid({ week, today, max, onEdit, onAdd }: { week: ReturnType<typeof weekOf>; today: string; max: number; onEdit: (e: PlanEntry) => void; onAdd: (d: string) => void }) {
  const { move, toggle } = usePlannerActions()
  const [over, setOver] = useState<string | null>(null)
  const byKey = new Map(week.list.map((e) => [e.key, e]))

  function drop(ev: DragEvent, d: string) {
    ev.preventDefault()
    setOver(null)
    const e = byKey.get(ev.dataTransfer.getData('text/plain'))
    if (e) void move(e, d)
  }

  return (
    <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-7">
      {week.days.map((d, i) => {
        const list = week.list.filter((e) => e.date === d)
        const sum = list.reduce((a, e) => a + e.minutes, 0)
        const isPast = d < today
        return (
          <section
            key={d}
            aria-label={fmtDay(d)}
            onDragOver={(ev) => {
              if (isPast) return
              ev.preventDefault()
              setOver(d)
            }}
            onDragLeave={() => setOver((o) => (o === d ? null : o))}
            onDrop={(ev) => !isPast && drop(ev, d)}
            className={cx('card flex min-w-0 flex-col p-2', over === d && 'ring-2 ring-accent', d === today && 'border-accent/60')}
          >
            <header className="mb-2 flex items-baseline justify-between gap-1 px-1">
              <span className={cx('text-sm font-semibold', d === today && 'text-accent')}>
                {WEEKDAY_SHORT[i]} <span className="num text-xs font-normal text-muted">{d.slice(8)}</span>
              </span>
              <span className={cx('num text-[11px]', sum > max ? 'text-amber-700 dark:text-amber-400' : 'text-muted')}>{fmtMinutes(sum)}</span>
            </header>
            <div className="mb-2 h-1 overflow-hidden rounded-full bg-line" aria-hidden>
              <div className={cx('h-full rounded-full', sum > max ? 'bg-amber-500' : 'bg-accent')} style={{ width: `${Math.min(100, (sum / max) * 100)}%` }} />
            </div>
            <ul className="flex-1 space-y-1.5">
              {list.map((e) => (
                <li
                  key={e.key}
                  draggable={!e.done}
                  onDragStart={(ev) => ev.dataTransfer.setData('text/plain', e.key)}
                  className={cx('group flex items-start gap-2 rounded-md border border-l-[3px] border-line bg-surface-2 p-1.5 text-xs', e.source === 'master' ? 'border-l-violet-500' : 'border-l-sky-500', !e.done && 'cursor-grab')}
                >
                  <Check checked={e.done} onChange={(v) => void toggle(e, v)} label={`Completar ${e.title}`} />
                  <button type="button" className="min-w-0 flex-1 text-left" onClick={() => onEdit(e)}>
                    <span className={cx('line-clamp-3 leading-snug', e.done && 'text-faint line-through')}>{e.title}</span>
                    <span className="num text-[10px] text-muted">{fmtMinutes(e.minutes)}{e.spent ? ` · real ${fmtMinutes(e.spent)}` : ''}</span>
                  </button>
                </li>
              ))}
            </ul>
            {!isPast && (
              <button type="button" onClick={() => onAdd(d)} className="mt-2 inline-flex min-h-8 items-center justify-center gap-1 rounded-md text-xs text-muted hover:bg-surface-2 hover:text-fg">
                <Plus className="size-3" /> Añadir
              </button>
            )}
          </section>
        )
      })}
      <p className="text-xs text-muted md:col-span-7">Arrastra un bloque a otro día (o ábrelo y cambia la fecha) para reprogramarlo. Lo que no completes se reparte solo entre los días que quedan.</p>
    </div>
  )
}

// ------------------------------------------------------------------ add / edit
function BlockModal({ entry, defaultDay, days, onClose }: { entry: PlanEntry | null; defaultDay: string; days: string[]; onClose: () => void }) {
  const { data, create, update } = useData()
  const { setMinutes, setSpent, move, toggle, removeBlock } = usePlannerActions()
  const own = !entry || !entry.item
  const [source, setSource] = useState(entry?.source ?? 'language')
  const [title, setTitle] = useState(entry?.title ?? '')
  const [detail, setDetail] = useState(entry?.detail ?? '')
  const [minutes, setMinutesText] = useState(String(entry?.minutes ?? 30))
  const [spent, setSpentText] = useState(String(entry?.spent ?? 0))
  const [date, setDate] = useState(entry?.date ?? defaultDay)
  const [language, setLanguage] = useState<LanguageId>(entry?.language ?? 'de')
  const [subject, setSubject] = useState(entry?.subject_id ?? '')
  const subjects = data.study_subjects.filter((s) => s.status === 'in_progress')
  const m = Number(minutes)
  const ok = title.trim().length > 0 && Number.isFinite(m) && m >= 5 && m <= 600 && /^\d{4}-\d{2}-\d{2}$/.test(date)

  async function save() {
    if (!ok) return
    const sp = Math.max(0, Number(spent) || 0)
    if (!entry) {
      await create('daily_blocks', { date, source, task: 'other', title: title.trim().slice(0, 200), detail: detail.trim(), minutes: m, spent_minutes: sp, is_done: false, plan_item_id: null, subject_id: source === 'master' ? subject || null : null, language: source === 'language' ? language : null, lesson: '', origin: 'manual' })
    } else if (own && entry.block) {
      await update('daily_blocks', entry.block.id, { date, title: title.trim().slice(0, 200), detail: detail.trim(), minutes: m, spent_minutes: sp, ...(entry.block.origin === 'manual' ? { source, language: source === 'language' ? language : null, subject_id: source === 'master' ? subject || null : null } : {}) })
    } else {
      if (m !== entry.minutes) await setMinutes(entry, m)
      if (sp !== entry.spent) await setSpent(entry, sp)
      if (date !== entry.date) await move(entry, date)
    }
    onClose()
  }

  const manual = !entry || entry.block?.origin === 'manual'
  return (
    <Modal
      open
      onClose={onClose}
      title={entry ? 'Editar bloque' : 'Nuevo bloque'}
      footer={
        <>
          {entry && own && (
            <Button variant="danger" className="mr-auto" onClick={() => { void removeBlock(entry); onClose() }}>
              <Trash2 className="size-4" /> Quitar
            </Button>
          )}
          {entry && (
            <Button onClick={() => { void toggle(entry, !entry.done); onClose() }}>{entry.done ? 'Marcar pendiente' : 'Completar'}</Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={!ok} onClick={() => void save()}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {manual && (
          <div>
            <span className="label">Etiqueta</span>
            <Segmented value={source} onChange={setSource} options={[{ value: 'master', label: 'Máster' }, { value: 'language', label: 'Idioma' }]} />
          </div>
        )}
        {manual && source === 'language' && (
          <Field label="Idioma">
            <select className="field" value={language} onChange={(e) => setLanguage(e.target.value as LanguageId)}>
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {LANGUAGE_FLAGS[l]} {LANGUAGE_NAMES[l]}
                </option>
              ))}
            </select>
          </Field>
        )}
        {manual && source === 'master' && subjects.length > 0 && (
          <Field label="Asignatura (opcional)">
            <select className="field" value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="">—</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Qué hacer">
          <input className="field" value={title} maxLength={200} disabled={!own} onChange={(e) => setTitle(e.target.value)} placeholder="p. ej. ML Supervisado · Repasar UA2 T02 + preguntas de desarrollo" />
        </Field>
        {own && (
          <Field label="Detalle (opcional)">
            <textarea className="field min-h-16" value={detail} maxLength={1000} onChange={(e) => setDetail(e.target.value)} />
          </Field>
        )}
        <div className="grid grid-cols-3 gap-3">
          <Field label="Día">
            <input type="date" className="field" value={date} min={entry?.done ? undefined : days[0] < toDateKey(new Date()) ? toDateKey(new Date()) : days[0]} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Minutos">
            <input className="field num" inputMode="numeric" value={minutes} onChange={(e) => setMinutesText(e.target.value)} />
          </Field>
          <Field label="Real (min)">
            <input className="field num" inputMode="numeric" value={spent} onChange={(e) => setSpentText(e.target.value)} />
          </Field>
        </div>
        {entry?.item && <p className="text-xs text-muted">Es una tarea del plan de estudio del Máster: el título se edita en Estudios; aquí cambias el día, los minutos y el tiempo real.</p>}
      </div>
    </Modal>
  )
}

// ------------------------------------------------------------------ settings
function SettingsModal({ settings, onClose }: { settings: Settings; onClose: () => void }) {
  const { saveSettings } = usePlannerActions()
  const [weekly, setWeekly] = useState(settings.weekly_minutes)
  const [daily, setDaily] = useState(settings.max_daily_minutes)
  const [days, setDays] = useState<number[]>(settings.study_days)
  return (
    <Modal
      open
      onClose={onClose}
      title="Presupuesto semanal"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            disabled={!days.length}
            onClick={() => {
              void saveSettings({ weekly_minutes: weekly, max_daily_minutes: daily, study_days: [...days].sort() })
              onClose()
            }}
          >
            Guardar
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <span className="label">
            Horas por semana: <span className="num font-semibold text-fg">{fmtMinutes(weekly)}</span>
          </span>
          <input type="range" className="w-full accent-[var(--color-accent,#0284c7)]" min={60} max={MAX_WEEKLY_MINUTES} step={15} value={weekly} onChange={(e) => setWeekly(Number(e.target.value))} aria-label="Minutos por semana" />
          <p className="mt-1 text-xs text-muted">Tope de 10 h. Lo realista en una semana normal son 6–7 h ({fmtMinutes(390)} por defecto). En semanas de exámenes el Máster ocupa lo que necesite e Idiomas baja al mínimo garantizado.</p>
          <div className="mt-2 flex gap-1">
            {[360, 390, 420].map((v) => (
              <Button key={v} size="sm" variant={weekly === v ? 'secondary' : 'ghost'} onClick={() => setWeekly(v)}>
                {fmtMinutes(v)}
              </Button>
            ))}
          </div>
        </div>
        <Field label="Máximo por día (minutos)">
          <input className="field num" type="number" min={15} max={600} step={5} value={daily} onChange={(e) => setDaily(Math.max(15, Math.min(600, Number(e.target.value) || 15)))} />
        </Field>
        <div>
          <span className="label">Días disponibles</span>
          <div className="grid grid-cols-7 gap-1">
            {WEEKDAY_SHORT.map((d, i) => {
              const on = days.includes(i)
              return (
                <button key={d} type="button" aria-pressed={on} onClick={() => setDays(on ? days.filter((x) => x !== i) : [...days, i])} className={cx('min-h-10 rounded-lg border text-xs transition', on ? 'border-accent bg-accent/10 font-semibold' : 'border-line bg-surface-2 text-muted')}>
                  {d}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </Modal>
  )
}
