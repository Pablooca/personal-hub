export const CHEAT_LEVELS = ['basico', 'intermedio', 'avanzado'] as const
export type CheatLevel = (typeof CHEAT_LEVELS)[number]

export interface Snippet {
  title: string
  code: string
  note?: string
}

export interface CheatSheet {
  id: string
  name: string
  /** Version the examples were written against. */
  version: string
  /** Official documentation. */
  docs: string
  levels: Record<CheatLevel, Snippet[]>
}
