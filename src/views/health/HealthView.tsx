import { useState } from 'react'
import { Footprints, Moon, Plus, Scale, UserRound } from 'lucide-react'
import { PageHeader } from '../../components/Shell'
import { Button, cx } from '../../components/ui'
import { useTab } from '../../state/nav'
import { ProfileModal } from './parts'
import { SleepModal, SleepPanel } from './Sleep'
import { StepsModal, StepsPanel } from './Steps'
import { WeightModal, WeightPanel } from './Weight'

type Tab = 'weight' | 'sleep' | 'steps'
const TABS: { id: Tab; label: string; add: string; icon: typeof Scale }[] = [
  { id: 'weight', label: 'Peso', add: 'Registrar peso', icon: Scale },
  { id: 'sleep', label: 'Sueño', add: 'Registrar noche', icon: Moon },
  { id: 'steps', label: 'Pasos', add: 'Registrar pasos', icon: Footprints },
]
const TAB_KEY = 'ph-health-tab'
const readTab = (): Tab => {
  try {
    const t = localStorage.getItem(TAB_KEY)
    return t === 'sleep' || t === 'steps' ? t : 'weight'
  } catch {
    return 'weight'
  }
}

export function HealthView() {
  const [tab, setTabState] = useTab<Tab>(TABS.map((t) => t.id), readTab())
  const [adding, setAdding] = useState(false)
  const [profile, setProfile] = useState(false)
  const setTab = (t: Tab) => {
    setTabState(t)
    try {
      localStorage.setItem(TAB_KEY, t)
    } catch {
      /* ignore */
    }
  }
  const current = TABS.find((t) => t.id === tab)!
  const add = () => setAdding(true)

  return (
    <>
      <PageHeader
        eyebrow="Bienestar"
        title="Salud"
        actions={
          <>
            <Button onClick={() => setProfile(true)}>
              <UserRound className="size-4" /> Perfil
            </Button>
            <Button variant="primary" onClick={add}>
              <Plus className="size-4" /> {current.add}
            </Button>
          </>
        }
      />

      <div role="tablist" aria-label="Secciones de salud" className="scrollbar-none -mx-4 mb-4 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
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

      {tab === 'weight' && <WeightPanel onAdd={add} />}
      {tab === 'sleep' && <SleepPanel onAdd={add} />}
      {tab === 'steps' && <StepsPanel onAdd={add} />}

      {adding && tab === 'weight' && <WeightModal log={null} onClose={() => setAdding(false)} />}
      {adding && tab === 'sleep' && <SleepModal log={null} onClose={() => setAdding(false)} />}
      {adding && tab === 'steps' && <StepsModal log={null} onClose={() => setAdding(false)} />}
      {profile && <ProfileModal onClose={() => setProfile(false)} />}
    </>
  )
}
