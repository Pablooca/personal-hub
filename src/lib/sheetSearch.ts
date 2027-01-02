/** Search in the cheat sheets, section by section. Pure: whoever needs it downloads the sheets. */
import type { Block, Section } from '../data/cheatsheets/parse.ts'
import type { CheatSheet } from '../data/cheatsheets/types.ts'
import { rank, type SearchHit } from './agenda.ts'

export const SHEETS_GROUP = 'Cheat Sheets'

export interface SheetEntry {
  /** `docker`, or `docker/<section>`. */
  id: string
  title: string
  detail: string
  text: string
}

const textOf = (b: Block) => (b.type === 'code' ? b.code : b.type === 'list' || b.type === 'check' ? b.items.join(' ') : b.type === 'table' ? [b.head, ...b.rows].flat().join(' ') : b.text)

/** `parse` comes with the sheets, so that nothing of theirs is in the first download. */
export const sheetEntries = (sheets: readonly CheatSheet[], parse: (source: string) => Section[]): SheetEntry[] =>
  sheets.flatMap((s) => {
    const name = s.title ?? s.name
    return [
      { id: s.id, title: name, detail: 'Ficha completa', text: s.name },
      ...parse(s.source).map((x) => ({ id: `${s.id}/${x.id}`, title: x.title, detail: name, text: `${s.name} ${x.blocks.map(textOf).join(' ')}` })),
    ]
  })

const hit = (e: SheetEntry, score: number): SearchHit => ({ key: `sheet-${e.id}`, group: SHEETS_GROUP, title: e.title, detail: e.detail, target: { kind: 'sheet', id: e.id }, score })

export function searchSheets(entries: readonly SheetEntry[], query: string, limit = 12): SearchHit[] {
  return entries
    .flatMap((e) => {
      const score = rank(query, e.title, e.detail, e.text)
      return score === null ? [] : [hit(e, score)]
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

export const sheetById = (entries: readonly SheetEntry[], id: string): SearchHit | undefined => {
  const e = entries.find((x) => x.id === id)
  return e && hit(e, 0)
}
