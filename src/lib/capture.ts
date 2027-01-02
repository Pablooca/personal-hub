/** What the «+» can add, how the search finds it, and the last one used. */
import { foldWords, rank } from './agenda.ts'

export const ADD_KINDS = ['task', 'expense', 'event', 'run', 'match', 'note'] as const
export type AddKind = (typeof ADD_KINDS)[number]

const VERBS = 'nuevo nueva añadir crear apuntar registrar'
export const ADD_ACTIONS: Record<AddKind, { title: string; detail: string; words: string }> = {
  task: { title: 'Nueva tarea', detail: 'Con fecha y proyecto, si quieres', words: 'tareas pendiente recordatorio todo hacer' },
  expense: { title: 'Nuevo gasto', detail: 'O un ingreso o ahorro', words: 'gastos ingreso ahorro movimiento compra pago dinero finanzas' },
  event: { title: 'Nuevo evento', detail: 'En la agenda', words: 'eventos cita reunión calendario' },
  run: { title: 'Nuevo entreno', detail: 'Running', words: 'entrenamiento correr carrera rodaje series' },
  match: { title: 'Registrar partida', detail: 'Registro rápido de Pokémon TCG', words: 'partidas pokémon game match ronda' },
  note: { title: 'Nueva nota', detail: 'Al final de las notas de un proyecto', words: 'notas apunte idea anotar' },
}

/** An action answers to the start of its words, in any order, as well as a title that starts like the search. */
export function searchActions(query: string): { kind: AddKind; score: number }[] {
  const asked = foldWords(query)
  if (!asked.length) return []
  return ADD_KINDS.flatMap((kind) => {
    const { title, words } = ADD_ACTIONS[kind]
    const known = foldWords(`${title} ${words} ${VERBS}`)
    return asked.every((w) => known.some((k) => k.startsWith(w))) ? [{ kind, score: Math.max(30, rank(query, title) ?? 0) }] : []
  })
}

const KEY = 'ph-add-last'
export function readLastAdd(): AddKind | null {
  try {
    const v = localStorage.getItem(KEY)
    return ADD_KINDS.find((k) => k === v) ?? null
  } catch {
    return null
  }
}
export function saveLastAdd(kind: AddKind) {
  try {
    localStorage.setItem(KEY, kind)
  } catch {
    /* private mode */
  }
}

export const NOTES_HEADING = '## Notas rápidas'
/** The note at the end of what is written, which stays exactly as it was. Notes in a row share one heading. */
export function appendNote(notes: string, text: string, date: string): string {
  const last = notes.split('\n').filter((l) => /^#{2,3}\s/.test(l)).at(-1)?.trim()
  const nl = !notes || notes.endsWith('\n') ? '' : '\n'
  const heading = last === NOTES_HEADING ? '' : `${notes.trim() ? '\n' : ''}${NOTES_HEADING}\n`
  return `${notes}${nl}${heading}- ${date}: ${text.trim()}`
}
