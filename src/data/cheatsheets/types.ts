/** The four parts of the technical section. */
export const PILLARS = ['reference', 'guides', 'recipes', 'checklists'] as const
export type Pillar = (typeof PILLARS)[number]

export const PILLAR_LABELS: Record<Pillar, string> = {
  reference: 'Referencia',
  guides: 'Guías',
  recipes: 'Recetas',
  checklists: 'Checklists',
}

export interface CheatSheet {
  id: string
  pillar: Pillar
  /** Short name, shown in the selector. */
  name: string
  /** Full title when the short name is not enough on its own ("Recetas de Python"). */
  title?: string
  /** Version the sheet was written against. */
  version?: string
  /** Reference links: title and URL. */
  refs: [title: string, url: string][]
  /** Theory followed by examples, topic by topic, in the Markdown subset of `parse.ts`. */
  source: string
}
