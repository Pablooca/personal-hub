import { CalendarCheck, Lock, Plane } from 'lucide-react'
import { Card, cx } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import { daysBetween } from '../../lib/studyPlan'
import { BIRMINGHAM_DAY1, DECK_LOCK, LIST_LOCK } from './shared'

const WEEKS: { from: string; to: string; title: string; items: string[] }[] = [
  { from: '2026-12-12', to: '2026-12-20', title: 'Base con tus dos mazos', items: ['Los dos mazos contra el top 6: Dragapult, Basic Box, N\'s Zoroark, Slowking, Ogerpon Meganium Hydrapple y Mega Excadrill.', 'Mínimo 3 partidas por emparejamiento y mazo, todas apuntadas en Entreno.'] },
  { from: '2026-12-21', to: '2026-12-27', title: 'Volumen (Navidad)', items: ['BO3 con reloj de 50 min el fin de semana.', 'Del 7.º al 12.º: Alakazam, Mega Rayquaza, Dhelmise, Crustle, Lucario Hariyama y las variantes de Dragapult.', 'Practica cerrar a tiempo: con 9 rondas, 6-2-1 entra y 6-3-0 no.'] },
  { from: '2026-12-28', to: '2027-01-03', title: 'Decisión', items: ['Compara tus dos mazos en Day 2 y en Versiones.', 'Domingo 3 de enero: mazo elegido.'] },
  { from: '2027-01-04', to: '2027-01-17', title: 'Un solo mazo', items: ['Entre semana 1 h (empieza el máster).', 'Ataca los emparejamientos con más impacto negativo en el simulador.', 'Cada cambio de lista = versión nueva, para medir si mejora.'] },
  { from: '2027-01-18', to: '2027-01-24', title: 'Pulir', items: ['Mira los regionales de mediados de enero y actualiza el meta.', 'Prueba 1-2 cartas técnicas y cierra la lista el domingo 24.'] },
  { from: '2027-01-25', to: '2027-01-29', title: 'Afinar sin quemarte', items: ['2-3 BO3 al día como mucho y repaso de tus notas por emparejamiento.', 'Lista registrada en RK9 dentro de plazo.', 'Duerme bien; el viernes 29, viaje.'] },
]

/** Countdown, key dates and the week-by-week plan to Birmingham (30–31 January 2027). */
export function PlanPanel() {
  const today = toDateKey(new Date())
  const left = daysBetween(today, BIRMINGHAM_DAY1)
  const dates = [
    { day: DECK_LOCK, label: 'Mazo elegido', icon: Lock },
    { day: LIST_LOCK, label: 'Lista cerrada', icon: CalendarCheck },
    { day: BIRMINGHAM_DAY1, label: 'Day 1 (se esperan 9 rondas BO3; 19 puntos para Day 2)', icon: Plane },
  ]
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-accent/40 bg-accent/5 p-3">
          <div className="eyebrow">Faltan</div>
          <div className="num text-3xl font-semibold">{left > 0 ? `${left} días` : left === 0 ? '¡Hoy!' : 'Terminado'}</div>
        </div>
        {dates.map((d) => {
          const n = daysBetween(today, d.day)
          return (
            <div key={d.day} className={cx('rounded-xl border p-3', n < 0 ? 'border-line bg-surface-2 text-muted' : 'border-line bg-surface')}>
              <div className="eyebrow flex items-center gap-1">
                <d.icon className="size-3.5" /> {d.label}
              </div>
              <div className="num font-semibold">{new Date(`${d.day}T12:00:00Z`).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
              <div className="text-[11px] text-muted">{n > 0 ? `en ${n} días` : n === 0 ? 'hoy' : 'hecho'}</div>
            </div>
          )
        })}
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {WEEKS.map((w) => {
          const now = w.from <= today && today <= w.to
          const past = w.to < today
          return (
            <Card key={w.from} className={cx(now && 'ring-2 ring-accent', past && 'opacity-60')} title={<span>{w.title}{now && <span className="ml-2 text-xs font-normal text-accent">esta semana</span>}</span>} action={<span className="num text-xs text-muted">{w.from.slice(8)}/{w.from.slice(5, 7)} – {w.to.slice(8)}/{w.to.slice(5, 7)}</span>}>
              <ul className="list-disc space-y-1 pl-4 text-sm">
                {w.items.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </Card>
          )
        })}
      </div>
      <p className="text-xs text-muted">Entre semana 1-1,5 h (15 min de meta o lista, 2-3 partidas BO1 con notas, 10 min apuntándolas); fines de semana 3-4 h en BO3 con reloj. En los regionales europeos de esta temporada el Day 1 fue de 8 rondas con corte en 16 puntos; para Birmingham se espera un Day 1 de 9 rondas con corte en 19 (6-2-1 o 7-2-0). Cambia la estructura en Day 2 si se confirma otra.</p>
    </div>
  )
}
