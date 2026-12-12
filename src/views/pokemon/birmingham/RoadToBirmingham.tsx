import { useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Segmented } from '../../../components/ui'
import { aggregate, type Scope } from '../../../lib/pokemon/meta'
import { useData } from '../../../state/data'
import { Day2Panel } from './Day2Panel'
import { MetaTable } from './MetaTable'
import { PlanPanel } from './PlanPanel'
import { PracticePanel } from './PracticePanel'
import { useMeta } from './useMeta'
import { VersionsPanel } from './VersionsPanel'

type Section = 'meta' | 'day2' | 'practice' | 'versions' | 'plan'
const SECTIONS: { value: Section; label: string }[] = [
  { value: 'meta', label: 'Metajuego' },
  { value: 'day2', label: 'Day 2' },
  { value: 'practice', label: 'Entreno' },
  { value: 'versions', label: 'Versiones' },
  { value: 'plan', label: 'Plan' },
]
const SECTION_KEY = 'ph-birmingham-section'
const DECK_KEY = 'ph-birmingham-deck'
const SCOPE_KEY = 'ph-birmingham-scope'
const read = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* private mode */
  }
}

/** Preparation for the Birmingham Regional: metagame, Day 2 odds, practice log, deck versions and plan. */
export function RoadToBirmingham() {
  const file = useMeta()
  const { data } = useData()
  const [section, setSection] = useState<Section>(() => (SECTIONS.some((s) => s.value === read(SECTION_KEY)) ? (read(SECTION_KEY) as Section) : 'meta'))
  const [scope, setScope] = useState<Scope>(() => (read(SCOPE_KEY) === 'ALL' ? 'ALL' : 'DRI'))
  const [deckId, setDeckId] = useState(() => read(DECK_KEY) ?? '')
  const meta = useMemo(() => (file ? aggregate(file, scope) : null), [file, scope])
  const deck = data.tcg_decks.find((d) => d.id === deckId)?.id ?? data.tcg_decks.at(-1)?.id ?? ''
  const pickDeck = (id: string) => (setDeckId(id), write(DECK_KEY, id))

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Road to Birmingham</h2>
          <p className="text-sm text-muted">Regional de Birmingham · 30–31 de enero de 2027</p>
        </div>
        {section !== 'plan' && (
          <Segmented<Scope>
            value={scope}
            onChange={(v) => (setScope(v), write(SCOPE_KEY, v))}
            options={[
              { value: 'DRI', label: 'Delta Reign' },
              { value: 'ALL', label: 'Toda la temporada' },
            ]}
          />
        )}
      </div>
      <Segmented<Section> className="mb-4" value={section} onChange={(v) => (setSection(v), write(SECTION_KEY, v))} options={SECTIONS} />
      {meta && file && section !== 'plan' && (
        <p className="mb-3 text-xs text-muted">
          {meta.events.length} {meta.events.length === 1 ? 'torneo' : 'torneos'} ({meta.events.map((e) => e.name.replace(/^(Regional|Internacional|Special Event) /, '')).join(', ')}) · {meta.players.toLocaleString('es-ES')} jugadores Máster · {meta.day2.toLocaleString('es-ES')} en Day 2 · datos de Limitless Labs del {file.updated}
        </p>
      )}
      {section === 'plan' ? (
        <PlanPanel />
      ) : !file || !meta ? (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Loader2 className="size-4 animate-spin" /> Cargando el metajuego…
        </p>
      ) : section === 'meta' ? (
        <MetaTable file={file} meta={meta} />
      ) : section === 'day2' ? (
        <Day2Panel file={file} meta={meta} deckId={deck} onDeck={pickDeck} />
      ) : section === 'practice' ? (
        <PracticePanel file={file} meta={meta} deckId={deck} onDeck={pickDeck} />
      ) : (
        <VersionsPanel file={file} meta={meta} />
      )}
    </div>
  )
}
