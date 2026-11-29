/**
 * Plan Diario state and actions on top of the shared dataset, plus the
 * autopilot that recalibrates the plan once the data is loaded.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toDateKey } from '../lib/dates'
import {
  entries,
  examPressure,
  loadByDay,
  planLanguageWeek,
  rebalance,
  settingsOf,
  weekBudget,
  weekKeys,
  weekStartKey,
  type PlanEntry,
  type Settings,
} from '../lib/dailyPlan'
import { languageQueue, languageStatus, type Course, type LessonState } from '../lib/languages'
import { addDaysKey, fmtDay } from '../lib/studyPlan'
import type { Dataset, LanguageId, NewRow, StudyPlan } from '../lib/types'
import { useData } from './data'

export const localDay = (iso: string) => toDateKey(new Date(iso))

/** Last day a Master task may go to: the end of its plan and never the exam day. */
const lastDay = (p: StudyPlan) => (p.exam_date && p.exam_date <= p.end_date ? addDaysKey(p.exam_date, -1) : p.end_date)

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
  const list = entries(d.study_plan_items, d.daily_blocks, days[0], days[6])
  const exam = examPressure(d.study_assessments, monday, localDay)
  const status = languageStatus(settings.language_phase, settings.language_status)
  const anyLanguage = Object.values(status).some((s) => s !== 'waiting')
  const master = list.filter((e) => e.source === 'master').reduce((a, e) => a + e.minutes, 0)
  const budget = weekBudget(settings, master, exam.active, anyLanguage)
  // In exam weeks the subjects with an exam go first in each day.
  const sorted = exam.active ? [...list].sort((a, b) => a.date.localeCompare(b.date) || Number(!exam.subjects.has(b.subject_id ?? '')) - Number(!exam.subjects.has(a.subject_id ?? ''))) : list
  return { days, list: sorted, exam, budget, status, today }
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
      if (e.language && (e.task === 'grammar' || e.task === 'vocab')) await syncProgress(e.language, e.lesson, e.task === 'grammar' ? { grammar_done: done } : { quizlet_done: done })
    },
    [update, ensureMirror, syncProgress],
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

  /**
   * Idiomas → Plan Diario: completing something in Idiomas ticks the matching
   * blocks (grammar/vocab/writing by key; an exam ticks this week's exam or review).
   */
  const completeTask = useCallback(
    async (language: LanguageId, lesson: string, task: 'grammar' | 'vocab' | 'writing' | 'test', done = true) => {
      const today = toDateKey(new Date())
      const monday = weekStartKey(today)
      const sunday = addDaysKey(monday, 6)
      let targets = data.daily_blocks.filter((b) => b.source === 'language' && b.lesson === lesson && b.task === task && b.is_done !== done)
      if (task === 'test') {
        const week = data.daily_blocks
          .filter((b) => b.source === 'language' && b.language === language && (b.task === 'test' || b.task === 'review') && !b.is_done && b.date <= sunday)
          .sort((a, b) => a.date.localeCompare(b.date))
        targets = week.slice(0, 1)
      }
      for (const b of targets) await update('daily_blocks', b.id, { is_done: done, spent_minutes: done && !b.spent_minutes ? b.minutes : b.spent_minutes })
    },
    [data.daily_blocks, update],
  )

  /** Mark a section studied / a deck imported in Idiomas, and keep the plan in step. */
  const setLesson = useCallback(
    async (language: LanguageId, key: string, kind: 'grammar' | 'vocab', value: boolean) => {
      await syncProgress(language, key, kind === 'grammar' ? { grammar_done: value } : { quizlet_done: value })
      await completeTask(language, key, kind, value)
    },
    [syncProgress, completeTask],
  )

  return { toggle, setSpent, setMinutes, move, removeBlock, saveSettings, syncProgress, completeTask, setLesson }
}

// ------------------------------------------------------------------ autopilot
const PLANNED_KEY = 'ph-plan-week-'
const readFlag = (k: string) => {
  try {
    return localStorage.getItem(k) === '1'
  } catch {
    return false
  }
}
const writeFlag = (k: string) => {
  try {
    localStorage.setItem(k, '1')
  } catch {
    /* ignore */
  }
}

/**
 * Runs in the background (once per day and whenever the settings change):
 * 1. unfinished blocks of past days move to the days left (or next week);
 * 2. the week gets its language blocks if it has none yet.
 */
export function PlannerAutopilot() {
  const { data, loading, createMany } = useData()
  const { move } = usePlannerActions()
  const busy = useRef(false)
  const done = useRef('')
  const settings = useMemo(() => settingsOf(data.planner_settings), [data.planner_settings])
  // Removing this week's generated blocks (re-plan) also wakes it up.
  const monday0 = weekStartKey(toDateKey(new Date()))
  const auto = data.daily_blocks.filter((b) => b.source === 'language' && b.origin === 'auto' && b.date >= monday0 && b.date <= addDaysKey(monday0, 6)).length
  const signature = `${toDateKey(new Date())}|${JSON.stringify(settings)}|${auto === 0}`

  useEffect(() => {
    if (loading || busy.current || done.current === signature) return
    busy.current = true
    const today = toDateKey(new Date())
    const monday = weekStartKey(today)
    void (async () => {
      try {
        // 1. Recalibrate past days (four weeks back is plenty).
        const plans = new Map(data.study_plans.map((p) => [p.id, lastDay(p)]))
        const all = entries(data.study_plan_items, data.daily_blocks, addDaysKey(monday, -28), addDaysKey(monday, 13))
        const moves = rebalance(all, today, settings, (e) => (e.item ? (plans.get(e.item.plan_id) ?? null) : null))
        for (const m of moves) await move(m.entry, m.to, 'Reajustada')

        // 2. Language blocks of this week.
        const flag = `${PLANNED_KEY}${monday}`
        const week = entries(data.study_plan_items, data.daily_blocks, monday, addDaysKey(monday, 6))
        const has = week.some((e) => e.source === 'language' && e.block?.origin === 'auto')
        if (!has && !readFlag(flag)) {
          const courses = await loadCourses()
          const status = languageStatus(settings.language_phase, settings.language_status)
          const planned = new Set(data.daily_blocks.filter((b) => b.source === 'language' && (!b.is_done || b.task === 'writing')).map((b) => `${b.lesson}:${b.task}`))
          const units = new Set(data.language_writings.map((w) => w.unit))
          const { queue, maintenance } = languageQueue(courses, status, lessonStates(data), (u) => units.has(u), planned)
          const exam = examPressure(data.study_assessments, monday, localDay)
          const master = week.filter((e) => e.source === 'master').reduce((a, e) => a + e.minutes, 0)
          const budget = weekBudget(settings, master, exam.active, Object.values(status).some((s) => s !== 'waiting'))
          const moved = new Map(moves.map((m) => [m.entry.key, m.to]))
          const load = loadByDay(week.map((e) => ({ ...e, date: moved.get(e.key) ?? e.date })))
          const rows = planLanguageWeek({ monday, today, settings, budget, queue, maintenance, load })
          if (rows.length) await createMany('daily_blocks', rows)
          writeFlag(flag)
        }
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

/** Regenerate this week's language blocks now (after changing the phase, for example). */
export function useReplanLanguages() {
  const { data, removeMany } = useData()
  return useCallback(
    async (monday: string) => {
      const ids = data.daily_blocks.filter((b) => b.source === 'language' && b.origin === 'auto' && !b.is_done && b.date >= monday && b.date <= addDaysKey(monday, 6)).map((b) => b.id)
      if (ids.length) await removeMany('daily_blocks', ids, { silent: true })
      try {
        localStorage.removeItem(`${PLANNED_KEY}${monday}`)
      } catch {
        /* ignore */
      }
    },
    [data.daily_blocks, removeMany],
  )
}

