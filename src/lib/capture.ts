/** What the «+» can add and the last one used. */
export const ADD_KINDS = ['task', 'expense', 'event', 'run', 'match', 'note'] as const
export type AddKind = (typeof ADD_KINDS)[number]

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
