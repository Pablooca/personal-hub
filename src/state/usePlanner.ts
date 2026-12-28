/**
 * Plan Diario state and actions on top of the shared dataset, plus the
 * autopilot that recalibrates the plan once the data is loaded.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toDateKey } from '../lib/dates'
import { entries, examPressure, rebalance, settingsOf, weekKeys, weekStartKey, type PlanEntry, type Settings } from '../lib/dailyPlan'
import { cascadeFirstPasses, dayInfo, lastDay } from '../lib/planner'
import { languageStatus, type Course, type LessonState } from '../lib/languages'
import { addDaysKey, fmtDay } from '../lib/studyPlan'
import type { Dataset, LanguageId, NewRow } from '../lib/types'
import { useData } from './data'

export const localDay = (iso: string) => toDateKey(new Date(iso))

/** Last day a Master task may go to: the end of its plan and never the exam day. */

// ------------------------------------------------------------------ curriculum
let coursesCache: Promise<Course[]> | null = null
/** The built-in textbooks (≈150 KB), downloaded the first time they are needed. */
export function loadCourses(): Promise<Course[]> {
  coursesCache ??= import('../data/languages').then((m) => m.COURSES).catch((e: unknown) => {
    coursesCache = null
    throw e
  })
  return coursesCache
}
export function useCourses(): Course[] | null {
  const [courses, setCourses] = useState<Course[] | null>(null)
  useEffect(() => {
    let alive = true
    loadCourses().then((c) => alive && setCourses(c)).catch(() => alive && setCourses([]))
    return () => {
      alive = false
    }
  }, [])
  return courses
}

// ------------------------------------------------------------------ derived state
export function lessonStates(d: Dataset): (lesson: string) => LessonState {
  const m = new Map(d.language_progress.map((p) => [p.lesson, p]))
  return (lesson) => {
    const p = m.get(lesson)
    return { grammar: Boolean(p?.grammar_done), vocab: Boolean(p?.quizlet_done) }
  }
}

export function weekOf(d: Dataset, settings: Settings, monday: string, today: string) {
  const days = weekKeys(monday)
  const list = entries(d.study_plan_items, d.daily_blocks, days[0], days[6], new Map(d.study_subjects.map((s) => [s.id, s.code || s.name])))
  const exam = examPressure(d.study_assessments, monday, localDay)
  const status = languageStatus(settings.language_phase, settings.language_status)
  // In exam weeks the subjects with an exam go first in each day.
  const sorted = exam.active ? [...list].sort((a, b) => a.date.localeCompare(b.date) || Number(!exam.subjects.has(b.subject_id ?? '')) - Number(!exam.subjects.has(a.subject_id ?? ''))) : list
  return { days, list: sorted, exam, status, today }
}

export function usePlanner(today = toDateKey(new Date())) {
  const { data } = useData()
  const settings = useMemo(() => settingsOf(data.planner_settings), [data.planner_settings])
  const monday = weekStartKey(today)
  const week = useMemo(() => weekOf(data, settings, monday, today), [data, settings, monday, today])
  return { settings, week }
}

// ------------------------------------------------------------------ actions
export function usePlannerActions() {
  const { data, create, update, remove } = useData()

  /** Mirror row of a Master task, created the first time its minutes change. */
  const ensureMirror = useCallback(
    async (e: PlanEntry, patch: Partial<NewRow<'daily_blocks'>>) => {
      if (!e.item) return
      if (e.block) return update('daily_blocks', e.block.id, patch)
      await create('daily_blocks', { date: e.item.date, source: 'master', task: e.task, title: e.title.slice(0, 200), detail: '', minutes: e.minutes, spent_minutes: e.spent, is_done: e.done, plan_item_id: e.item.id, subject_id: e.item.subject_id, language: null, lesson: '', origin: 'auto', ...patch })
    },
    [create, update],
  )

  /** Language progress follows the blocks: a finished grammar block ticks the grammar sheet, etc. */
  const syncProgress = useCallback(
    async (language: LanguageId, lesson: string, patch: { grammar_done?: boolean; quizlet_done?: boolean }) => {
      const row = data.language_progress.find((p) => p.lesson === lesson)
      const today = toDateKey(new Date())
      if (row) {
        const next = { ...row, ...patch }
        // A section key only uses grammar_done and a deck key only quizlet_done: the date is when it was ticked.
        const on = next.grammar_done || next.quizlet_done
        await update('language_progress', row.id, { ...patch, completed_on: on ? (row.completed_on && (row.grammar_done || row.quizlet_done) ? row.completed_on : today) : null })
      } else await create('language_progress', { language, lesson, grammar_done: false, quizlet_done: false, notes: '', ...patch, completed_on: patch.grammar_done || patch.quizlet_done ? today : null })
    },
    [data.language_progress, create, update],
  )

  const toggle = useCallback(
    async (e: PlanEntry, done: boolean) => {
      const spent = done && !e.spent ? e.minutes : e.spent
      if (e.item) {
        await update('study_plan_items', e.item.id, { is_done: done })
        if (e.block || spent !== e.spent) await ensureMirror(e, { is_done: done, spent_minutes: spent })
        return
      }
      if (!e.block) return
      await update('daily_blocks', e.block.id, { is_done: done, spent_minutes: spent })
    },
    [update, ensureMirror],
  )

  const setSpent = useCallback(
    async (e: PlanEntry, minutes: number) => {
      const m = Math.max(0, Math.min(1440, Math.round(minutes)))
      if (e.item) return ensureMirror(e, { spent_minutes: m })
      if (e.block) await update('daily_blocks', e.block.id, { spent_minutes: m })
    },
    [ensureMirror, update],
  )

  const setMinutes = useCallback(
    async (e: PlanEntry, minutes: number) => {
      const m = Math.max(5, Math.min(600, Math.round(minutes)))
      if (e.item) return ensureMirror(e, { minutes: m })
      if (e.block) await update('daily_blocks', e.block.id, { minutes: m })
    },
    [ensureMirror, update],
  )

  const move = useCallback(
    async (e: PlanEntry, to: string, why = 'Movida') => {
      if (e.date === to) return
      if (e.item) {
        const note = `${why} desde el ${fmtDay(e.date)}.`
        const notes = /(Reajustada|Movida) desde el [^.]+\./.test(e.item.notes) ? e.item.notes.replace(/(Reajustada|Movida) desde el [^.]+\./, note) : [e.item.notes, note].filter(Boolean).join('\n')
        await update('study_plan_items', e.item.id, { date: to, notes })
        if (e.block) await update('daily_blocks', e.block.id, { date: to })
        return
      }
      if (e.block) await update('daily_blocks', e.block.id, { date: to })
    },
    [update],
  )

  const removeBlock = useCallback(async (e: PlanEntry) => e.block && !e.item && remove('daily_blocks', e.block.id), [remove])

  const saveSettings = useCallback(
    async (patch: Partial<Omit<Settings, 'id'>>) => {
      const row = data.planner_settings[0]
      if (row) await update('planner_settings', row.id, patch)
      else await create('planner_settings', { ...settingsOf([]), ...patch } as NewRow<'planner_settings'>)
    },
    [data.planner_settings, create, update],
  )

  /** Mark a section studied / a deck imported in Idiomas. */
  const setLesson = useCallback(
    (language: LanguageId, key: string, kind: 'grammar' | 'vocab', value: boolean) => syncProgress(language, key, kind === 'grammar' ? { grammar_done: value } : { quizlet_done: value }),
    [syncProgress],
  )

  return { toggle, setSpent, setMinutes, move, removeBlock, saveSettings, syncProgress, setLesson }
}

// ------------------------------------------------------------------ autopilot
/**
 * Runs in the background once per day: unfinished Master tasks of past days
 * move to the days left (or next week). Languages are not planned any more:
 * the pending language blocks generated by the old unified plan are removed.
 */
export function PlannerAutopilot() {
  const { data, loading, removeMany } = useData()
  const { move } = usePlannerActions()
  const busy = useRef(false)
  const done = useRef('')
  const settings = useMemo(() => settingsOf(data.planner_settings), [data.planner_settings])
  const signature = `${toDateKey(new Date())}|${JSON.stringify(settings)}`

  useEffect(() => {
    if (loading || busy.current || done.current === signature) return
    busy.current = true
    const today = toDateKey(new Date())
    const monday = weekStartKey(today)
    void (async () => {
      try {
        const stale = data.daily_blocks.filter((b) => b.source === 'language' && !b.is_done).map((b) => b.id)
        if (stale.length) await removeMany('daily_blocks', stale, { silent: true })
        // Topics without tests no longer get an "autotest (10 preguntas propias)": the pending ones go.
        const autotests = new Set(data.study_plan_items.filter((i) => i.kind === 'test' && !i.test_id && !i.is_done && (i.origin === 'module' || i.origin === 'rebuild') && /autotest/i.test(i.title)).map((i) => i.id))
        if (autotests.size) {
          const mirrors = data.daily_blocks.filter((b) => b.plan_item_id && autotests.has(b.plan_item_id)).map((b) => b.id)
          if (mirrors.length) await removeMany('daily_blocks', mirrors, { silent: true })
          await removeMany('study_plan_items', [...autotests], { silent: true })
        }

        // A first pass left undone pushes the following ones a day (one a day), with their tests and reviews.
        const info = dayInfo(data)
        const everything = new Map(entries(data.study_plan_items, data.daily_blocks, '0000-01-01', '9999-12-31').flatMap((e) => (e.item ? [[e.item.id, e]] : [])))
        const skip = new Set<string>()
        const floor = new Map<string, string>()
        for (const plan of data.study_plans) {
          const cascade = cascadeFirstPasses(data.study_plan_items.filter((i) => i.plan_id === plan.id), today, lastDay(plan), info)
          for (const [topic, day] of cascade.floor) floor.set(topic, day)
          for (const m of cascade.moves) {
            skip.add(m.id)
            const e = everything.get(m.id)
            if (e) await move(e, m.to, 'Reajustada')
          }
        }

        // Recalibrate past days (four weeks back is plenty).
        const plans = new Map(data.study_plans.map((p) => [p.id, lastDay(p)]))
        const all = entries(data.study_plan_items, data.daily_blocks, addDaysKey(monday, -28), addDaysKey(monday, 13))
        const moves = rebalance(all, today, settings, (e) => (e.item ? (plans.get(e.item.plan_id) ?? null) : null), { skip, floor })
        for (const m of moves) await move(m.entry, m.to, 'Reajustada')
        done.current = signature
      } finally {
        busy.current = false
      }
    })()
    // Runs per day/settings; the data read is the one at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, signature])

  return null
}
