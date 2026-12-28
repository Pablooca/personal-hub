import { cx } from '../../components/ui'
import { COLOR_BG } from '../../lib/categories'
import type { StudySubject } from '../../lib/types'
import { useData } from '../../state/data'

/** What each subject abbreviation means ("SIA = Sistemas…"). `ids` limits it to the subjects shown. */
export function SubjectLegend({ subjects, ids, className }: { subjects?: StudySubject[]; ids?: Iterable<string | null>; className?: string }) {
  const { data } = useData()
  const want = ids ? new Set([...ids].filter(Boolean)) : null
  const list = (subjects ?? data.study_subjects).filter((s) => s.code.trim() && s.code.trim() !== s.name.trim() && (!want || want.has(s.id)))
  if (!list.length) return null
  return (
    <p className={cx('flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted', className)} aria-label="Leyenda de asignaturas">
      {list.map((s) => (
        <span key={s.id} className="inline-flex min-w-0 items-center gap-1">
          <span className={cx('size-1.5 shrink-0 rounded-full', COLOR_BG[s.color])} />
          <strong className="font-semibold text-fg">{s.code}</strong> = <span className="truncate">{s.name}</span>
        </span>
      ))}
    </p>
  )
}
