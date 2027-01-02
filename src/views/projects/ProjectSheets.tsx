import { useEffect, useState } from 'react'
import { BookOpen, ListChecks } from 'lucide-react'
import { Card, ProgressBar } from '../../components/ui'
import type { CheatSheet } from '../../data/cheatsheets'
import { parseSheet } from '../../data/cheatsheets/parse'
import { roadmapIdOf } from '../../data/roadmap/link'
import { tickedIn } from '../../lib/checklists'
import { CHECKLISTS, SHEET_TITLES, checkIds, chooseChecklist, citedSheets, isSoftware, matchedSheets, sheetTarget, type SheetRef } from '../../lib/projectSheets'
import type { Project } from '../../lib/types'
import { useData } from '../../state/data'
import { useNav } from '../../state/nav'
import { ShortList } from '../overview/ShortList'

/** Checklists of the project with their progress, and the cheat sheets it needs. */
export function ProjectSheets({ project }: { project: Project }) {
  const { data, lote2Ready } = useData()
  const { open } = useNav()

  // The roadmap writes the sections in the notes. If they were deleted from there, it still knows them (it is heavy: only then).
  const cited = citedSheets(project.notes)
  const roadmapId = cited.length ? null : roadmapIdOf(project)
  const [hub, setHub] = useState<SheetRef[]>([])
  useEffect(() => {
    if (!roadmapId) return setHub([])
    let live = true
    import('../../data/roadmap').then(
      ({ ROADMAP }) => live && setHub((ROADMAP.find((p) => p.id === roadmapId)?.hub ?? []).map(([sheet, section]) => ({ sheet, section }))),
      () => {},
    )
    return () => {
      live = false
    }
  }, [roadmapId])

  const exact = cited.length ? cited : hub
  const refs = exact.length ? exact : matchedSheets(project)
  const ticks = new Map(CHECKLISTS.map((id) => [id, lote2Ready ? tickedIn(data.project_checklists, project.id, id) : new Set<string>()]))
  const software = isSoftware(project, refs)
  // «Repositorios plantilla» is about making templates: only if it is being used.
  const lists = CHECKLISTS.filter((id) => ticks.get(id)!.size > 0 || (software && id !== 'templates'))

  // How many items each list has is in the sheets themselves, which load apart.
  const [sheets, setSheets] = useState<CheatSheet[] | null>(null)
  const counting = lote2Ready && lists.length > 0
  useEffect(() => {
    if (!counting) return
    let live = true
    import('../../data/cheatsheets').then((m) => live && setSheets(m.CHEATSHEETS), () => {})
    return () => {
      live = false
    }
  }, [counting])

  if (!lists.length && !refs.length) return null
  const row = 'flex w-full min-w-0 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-surface-2 pointer-coarse:min-h-11'
  return (
    <Card title="Cheat sheets y checklists" bodyClass="space-y-3 p-3">
      {lists.length > 0 && (
        <ul aria-label="Checklists del proyecto">
          {lists.map((id) => {
            const source = sheets?.find((s) => s.id === id)?.source
            const ids = source ? checkIds(parseSheet(source)) : null
            const done = ids ? ids.filter((i) => ticks.get(id)!.has(i)).length : ticks.get(id)!.size
            return (
              <li key={id}>
                <button
                  type="button"
                  className={row}
                  onClick={() => {
                    if (lote2Ready) chooseChecklist(id, project.id)
                    open({ kind: 'sheet', id })
                  }}
                >
                  <ListChecks className="size-4 shrink-0 text-emerald-500" />
                  <span className="min-w-0 flex-1 truncate">{SHEET_TITLES[id]}</span>
                  {lote2Ready && (
                    <>
                      {ids && <ProgressBar className="!w-16 shrink-0 sm:!w-24" value={(done / ids.length) * 100} tone="emerald" label={`Progreso de ${SHEET_TITLES[id]}`} />}
                      <span className="num w-10 shrink-0 text-right text-xs text-muted">{ids ? `${done}/${ids.length}` : done}</span>
                    </>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {refs.length > 0 && (
        <div className={lists.length > 0 ? 'border-t border-line pt-3' : undefined}>
          <ShortList
            max={4}
            className="grid grid-cols-1 sm:grid-cols-2"
            rows={refs.map((r, i) => (
              <li key={i} className="min-w-0">
                <button type="button" className={row} onClick={() => open({ kind: 'sheet', id: sheetTarget(r) })}>
                  <BookOpen className="size-4 shrink-0 text-sky-500" />
                  <span className="min-w-0">
                    <span className="block truncate">{r.section ?? SHEET_TITLES[r.sheet]}</span>
                    {r.section && <span className="block truncate text-[11px] text-muted">{SHEET_TITLES[r.sheet]}</span>}
                  </span>
                </button>
              </li>
            ))}
          />
        </div>
      )}
    </Card>
  )
}
