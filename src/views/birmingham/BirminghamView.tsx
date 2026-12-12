import { useState } from 'react'
import { BarChart3, BookOpen, CalendarDays, Dices, Dumbbell, FlaskConical, Loader2, PlayCircle, Target } from 'lucide-react'
import { PageHeader } from '../../components/Shell'
import { Segmented, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import { daysBetween } from '../../lib/studyPlan'
import type { Scope } from '../../lib/pokemon/meta'
import { BlueprintsPanel } from './BlueprintsPanel'
import { BirminghamProvider, useBirmingham } from './context'
import { Day2Panel } from './Day2Panel'
import { ImpactPanel } from './ImpactPanel'
import { LabPanel } from './LabPanel'
import { MetaTable } from './MetaTable'
import { PlanPanel } from './PlanPanel'
import { ReplayPanel } from './ReplayPanel'
import { BIRMINGHAM_DAY1 } from './shared'
import { TrainingPanel } from './TrainingPanel'
import { useMeta } from './useMeta'

type Tab = 'training' | 'day2' | 'impact' | 'replays' | 'lab' | 'blueprints' | 'meta' | 'plan'
const TABS: { id: Tab; label: string; icon: typeof Dumbbell }[] = [
  { id: 'training', label: 'Entreno', icon: Dumbbell },
  { id: 'day2', label: 'Day 2', icon: Dices },
  { id: 'impact', label: 'Impacto', icon: Target },
  { id: 'replays', label: 'Replays', icon: PlayCircle },
  { id: 'lab', label: 'Laboratorio', icon: FlaskConical },
  { id: 'blueprints', label: 'Fichas', icon: BookOpen },
  { id: 'meta', label: 'Metajuego', icon: BarChart3 },
  { id: 'plan', label: 'Plan', icon: CalendarDays },
]
const TAB_KEY = 'ph-bham-tab'
const readTab = (): Tab => {
  try {
    const t = localStorage.getItem(TAB_KEY)
    return TABS.some((x) => x.id === t) ? (t as Tab) : 'training'
  } catch {
    return 'training'
  }
}

/** Road to Birmingham: pro-player preparation hub for the Birmingham Regional (30–31 January 2027). */
export function BirminghamView() {
  const file = useMeta()
  const [tab, setTabS] = useState<Tab>(readTab)
  const setTab = (t: Tab) => {
    setTabS(t)
    try {
      localStorage.setItem(TAB_KEY, t)
    } catch {
      /* ignore */
    }
  }
  const left = daysBetween(toDateKey(new Date()), BIRMINGHAM_DAY1)

  return (
    <>
      <PageHeader
        eyebrow="Regional de Birmingham · 30–31 ene 2027"
        title="Road to Birmingham"
        actions={
          <span className="num rounded-lg border border-accent/40 bg-accent/10 px-3 py-1.5 text-sm font-semibold text-accent">
            {left > 0 ? `Faltan ${left} días` : left === 0 ? '¡Hoy es el día!' : 'Terminado'}
          </span>
        }
      />
      <div role="tablist" aria-label="Secciones de Road to Birmingham" className="scrollbar-none -mx-4 mb-4 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cx('-mb-px flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium transition', tab === id ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg')}
          >
            <Icon className={cx('size-4', tab === id && 'text-accent')} /> {label}
          </button>
        ))}
      </div>
      {tab === 'plan' ? (
        <PlanPanel />
      ) : !file ? (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Loader2 className="size-4 animate-spin" /> Cargando el metajuego…
        </p>
      ) : (
        <BirminghamProvider file={file}>
          <MetaStrip />
          {tab === 'training' && <TrainingPanel />}
          {tab === 'day2' && <Day2Panel />}
          {tab === 'impact' && <ImpactPanel />}
          {tab === 'replays' && <ReplayPanel />}
          {tab === 'lab' && <LabPanel />}
          {tab === 'blueprints' && <BlueprintsPanel />}
          {tab === 'meta' && <MetaTable />}
        </BirminghamProvider>
      )}
    </>
  )
}

/** Data source line and the meta scope switch. */
function MetaStrip() {
  const { file, meta, scope, setScope, pinned, rounds, need } = useBirmingham()
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <p className="min-w-0 text-xs text-muted">
        {meta.events.length} torneos · {meta.players.toLocaleString('es-ES')} Máster · {meta.decks.length} arquetipos (100 % del campo) · Limitless Labs, {file.updated} · {rounds} rondas, {need}+ pts
        {pinned.size > 0 && <span className="text-accent"> · proyección Birmingham activa ({pinned.size})</span>}
      </p>
      <Segmented<Scope>
        value={scope}
        onChange={setScope}
        options={[
          { value: 'DRI', label: 'Delta Reign' },
          { value: 'ALL', label: 'Toda la temporada' },
        ]}
      />
    </div>
  )
}
