import { Badge } from '../../components/ui'
import type { PlanEntry } from '../../lib/dailyPlan'
import { LANGUAGE_FLAGS, LANGUAGE_NAMES } from '../../lib/languages'

/** "Máster" or "🇩🇪 Alemán". */
export function SourceBadge({ e }: { e: Pick<PlanEntry, 'source' | 'language'> }) {
  return e.source === 'master' ? (
    <Badge className="border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300">Máster</Badge>
  ) : (
    <Badge className="border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300">{e.language ? `${LANGUAGE_FLAGS[e.language]} ${LANGUAGE_NAMES[e.language]}` : 'Idioma'}</Badge>
  )
}
