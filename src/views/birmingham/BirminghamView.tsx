import { useState } from 'react'
import { BarChart3, BookOpen, Swords, CalendarDays, Dices, Dumbbell, ListChecks, Loader2, PlayCircle, Target, Trophy, Zap } from 'lucide-react'
import { PageHeader } from '../../components/Shell'
import { Button, Modal, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import { daysBetween } from '../../lib/studyPlan'
import { useData } from '../../state/data'
import { useTab } from '../../state/nav'
import { router, useRoute } from '../../state/router'
import { Calculator, type CalcSeed } from '../pokemon/Calculator'
import { MatchModal } from '../pokemon/MatchModal'
import { Tournaments } from '../pokemon/Tournaments'
import { ArchetypePanel } from './ArchetypePanel'
import { BlueprintsPanel } from './BlueprintsPanel'
import { BirminghamProvider, useBirmingham } from './context'
import { Day2Panel } from './Day2Panel'
import { Guide } from './Guide'
import { ImpactPanel } from './ImpactPanel'
import { LogPanel, type OpenLog } from './LogPanel'
import { QuickLog } from './QuickLog'
import type { LogEntry } from '../../lib/pokemon/quickLog'
import type { Tournament } from '../../lib/types'
import { MetaTable } from './MetaTable'
import { ReplayPanel } from './ReplayPanel'
import { BIRMINGHAM_DAY1, defaultFormat } from './shared'
import { TodayPanel } from './TodayPanel'
import { TrainingPanel } from './TrainingPanel'
import { useMeta } from './useMeta'

type Tab = 'today' | 'log' | 'archetype' | 'training' | 'tournaments' | 'replays' | 'day2' | 'impact' | 'blueprints' | 'meta'
const TABS: { id: Tab; label: string; icon: typeof Dumbbell }[] = [
  { id: 'today', label: 'Hoy', icon: CalendarDays },
  { id: 'log', label: 'Registro', icon: ListChecks },
  { id: 'archetype', label: 'Mega Lucario', icon: Swords },
  { id: 'training', label: 'Entreno', icon: Dumbbell },
  { id: 'tournaments', label: 'Torneos', icon: Trophy },
  { id: 'replays', label: 'Replays', icon: PlayCircle },
  { id: 'day2', label: 'Day 2', icon: Dices },
  { id: 'impact', label: 'Impacto', icon: Target },
  { id: 'blueprints', label: 'Fichas', icon: BookOpen },
  { id: 'meta', label: 'Metajuego', icon: BarChart3 },
]
/** Road to Birmingham: preparation hub for the Birmingham Regional (30–31 January 2027). */
export function BirminghamView() {
  const file = useMeta()
  const { data } = useData()
  // Always opens on today's plan.
  const [tab, setTab] = useTab<Tab>(TABS.map((t) => t.id), 'today')
  const [registering, setRegistering] = useState<number | null>(null)
  // Quick log: `n` remounts it; edit / tournament prefill it.
  const [quick, setQuick] = useState<{ n: number; edit?: LogEntry; tournament?: Tournament } | null>(null)
  const openLog: OpenLog = (o) => setQuick({ n: Date.now(), ...o })
  const [calc, setCalc] = useState<CalcSeed | null>(null)
  const today = toDateKey(new Date())
  const left = daysBetween(today, BIRMINGHAM_DAY1)
  const register = () => openLog({})
  const fullForm = () => setRegistering(0)
  const deckPref = (() => {
    try {
      return JSON.parse(localStorage.getItem('ph-bham-deck') ?? '""') as string
    } catch {
      return ''
    }
  })()
  const defaultDeck = data.tcg_decks.find((d) => d.id === deckPref)?.id ?? data.tcg_decks.find((d) => d.testing === 'active')?.id

  return (
    <>
      <PageHeader
        eyebrow="Regional de Birmingham · 30–31 ene 2027"
        title="Road to Birmingham"
        actions={
          <>
            <span className="num rounded-lg border border-accent/40 bg-accent/10 px-3 py-1.5 text-sm font-semibold text-accent">{left > 0 ? `Faltan ${left} días` : left === 0 ? '¡Hoy es el día!' : 'Terminado'}</span>
            <Button variant="primary" onClick={register} disabled={!file}>
              <Zap className="size-4" /> Registrar partida
            </Button>
          </>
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
      {!file ? (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Loader2 className="size-4 animate-spin" /> Cargando el metajuego…
        </p>
      ) : (
        <BirminghamProvider file={file}>
          <TabGuide tab={tab} />
          {tab !== 'today' && tab !== 'tournaments' && tab !== 'log' && <MetaStrip />}
          {tab === 'today' && <TodayPanel onRegister={register} />}
          {tab === 'log' && <LogPanel onLog={openLog} />}
          {tab === 'archetype' && <ArchetypePanel />}
          {tab === 'training' && <TrainingPanel onRegister={register} />}
          {tab === 'tournaments' && <TournamentsTab onCalculator={setCalc} />}
          {tab === 'replays' && <ReplayPanel onRegister={fullForm} />}
          {tab === 'day2' && <Day2Panel />}
          {tab === 'impact' && <ImpactPanel />}
          {tab === 'blueprints' && <BlueprintsPanel />}
          {tab === 'meta' && <MetaTable />}
          {quick && (
            <QuickLog
              key={quick.n}
              edit={quick.edit}
              tournament={quick.tournament}
              onClose={() => setQuick(null)}
              onFullForm={
                quick.tournament
                  ? undefined
                  : () => {
                      setQuick(null)
                      fullForm()
                    }
              }
            />
          )}
        </BirminghamProvider>
      )}
      {calc && (
        <Modal open full dirty={false} onClose={() => setCalc(null)} title={`Calculadora · ${calc.name}`}>
          <Calculator key={calc.key} seed={calc} />
        </Modal>
      )}
      {registering !== null && (
        <MatchModal
          key={registering}
          game="tcg"
          match={null}
          defaults={{ deckId: defaultDeck, format: defaultFormat(today) }}
          onClose={() => setRegistering(null)}
          onSaved={(another) => setRegistering(another ? registering + 1 : null)}
        />
      )}
    </>
  )
}

/** What each tab is for. */
function TabGuide({ tab }: { tab: Tab }) {
  const { real, from } = useBirmingham()
  const cut = `${real.rounds} rondas y ${real.need} puntos`
  const since = from === '2000-01-01' ? '' : ` Solo cuentan las partidas desde el ${from.slice(8)}/${from.slice(5, 7)}/${from.slice(0, 4)}; todas siguen sumando en Pokémon.`
  switch (tab) {
    case 'today':
      return (
        <Guide id="today-v2" title="Hoy: fechas clave, lo que llevas jugado y con qué mazo vas mejor">
          <p>Sin objetivos ni calendario: juegas cuando puedes. Aquí ves las partidas de hoy, de los últimos 7 días y desde el inicio, las fechas clave hasta Birmingham y la comparativa de los mazos que estás probando para elegir el que más opciones tiene de pasar el corte ({cut}).</p>
        </Guide>
      )
    case 'log':
      return (
        <Guide id="log" title="Registro: tus partidas, en qué fallas y tus torneos">
          <p>Registra cada partida en segundos (resultado, rival, si empezaste y, si pierdes, por qué). Arriba, tu winrate por formato y por turno, los matchups con su motivo de derrota más repetido y en qué se te van las derrotas. Crea un torneo una vez y cada ronda es un registro rápido. Toca una partida para corregirla.</p>
        </Guide>
      )
    case 'archetype':
      return (
        <Guide id="archetype" title="Mega Lucario ex: el mazo que juegas en Birmingham, según todos los resultados reales">
          <p>Todas las listas de Mega Lucario (y su versión con Hariyama) del formato actual en Limitless: los Regionals e Internacionales, con todos sus jugadores Máster, y los torneos online grandes. Tres bloques: qué cartas son esqueleto y cuáles techs (y qué cambian), el win rate contra cada rival sumando todas sus rondas, y las listas con mejores resultados, que puedes copiar para PTCGL con sus rondas una a una.</p>
        </Guide>
      )
    case 'training':
      return (
        <Guide id="training" title="Entreno: el análisis profundo del mazo que estás probando">
          <p>Probabilidad real de Day 2, winrate ponderado por el meta de torneo, consistencia, auto-derrotas, rendimiento empezando 1.º o 2.º, puntos ciegos y volumen. Elige el mazo en el pool; registra cada partida pegando su log.{since}</p>
        </Guide>
      )
    case 'tournaments':
      return (
        <Guide id="tournaments" title="Torneos: los que juegas durante la preparación, online o presenciales">
          <p>Registra cada torneo (League Challenge, Cup, online de Limitless…) con su modalidad, mazo y rondas. Sus rondas cuentan como partidas del entreno con ese mazo y también en Pokémon. Aquí solo salen los torneos desde el inicio del entreno; el historial completo sigue en Pokémon → Torneos.</p>
        </Guide>
      )
    case 'replays':
      return (
        <Guide id="replays" title="Replays: revisa tus partidas tablero a tablero">
          <p>Cada partida que registras con su Game Log de TCG Live aparece aquí. Avanza acción a acción o por turnos y marca misplays, jugadas clave y puntos de inflexión para repasarlos antes del torneo.</p>
        </Guide>
      )
    case 'day2':
      return (
        <Guide id="day2" title="Day 2: cuántas veces pasarías el corte con tu lista">
          <p>Simula 10 000 torneos de {cut} (la estructura real de los {real.agree} torneos de esta temporada, de {real.minPlayers.toLocaleString('es-ES')} a {real.maxPlayers.toLocaleString('es-ES')} Máster). El meta de rivales es fijo: la proyección de los últimos torneos.</p>
        </Guide>
      )
    case 'impact':
      return (
        <Guide id="impact" title="Impacto: qué rivales te suben o te bajan la probabilidad de Day 2">
          <p>Cada fila es un rival: cuánto sale en Birmingham, cuántas veces le ganas y cuántos puntos de probabilidad de pasar el corte ganas (verde) o pierdes (rojo) por él. Los rojos de arriba son donde más rinde cambiar cartas o practicar.</p>
        </Guide>
      )
    case 'blueprints':
      return (
        <Guide id="blueprints" title="Fichas: tu plan de juego contra cada arquetipo">
          <p>Qué elegir con la moneda, prioridades de turno 1 y 2, ruta de premios y cartas a respetar. Sirven sobre todo para los cruces que casi no salen en el ladder pero sí en torneo.</p>
        </Guide>
      )
    case 'meta':
      return (
        <Guide id="meta" title="Metajuego: el 100 % de los arquetipos y hacia dónde va">
          <p>Todos los arquetipos de los torneos oficiales de la temporada (Limitless Labs) con uso en Day 1 y Day 2, conversión, winrate y tendencia. La proyección para Birmingham da más peso a los torneos recientes.</p>
        </Guide>
      )
  }
}

/** Where the numbers come from. Fixed: real structure and current-format projection. */
function MetaStrip() {
  const { file, meta, rounds, need } = useBirmingham()
  return (
    <p className="mb-3 text-xs text-muted">
      {meta.events.length} torneos del formato actual · {meta.players.toLocaleString('es-ES')} Máster · {meta.decks.length} arquetipos · Limitless Labs, {file.updated} · corte real: {rounds} rondas, {need}+ pts · uso proyectado con más peso para los torneos recientes
    </p>
  )
}

/** Tournaments of the preparation (from the training start), with the same form as Pokémon. */
function TournamentsTab({ onCalculator }: { onCalculator: (s: CalcSeed) => void }) {
  const [, id] = useRoute().parts
  const { from } = useBirmingham()
  return (
    <Tournaments
      game="tcg"
      since={from === '2000-01-01' ? undefined : from}
      openId={id ?? null}
      onOpen={(next) => (next ? router().navigate({ view: 'birmingham', parts: ['tournaments', next] }) : router().up({ view: 'birmingham', parts: ['tournaments'] }))}
      onCalculator={onCalculator}
    />
  )
}
