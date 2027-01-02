import { Loader2 } from 'lucide-react'
import { tieText } from '../../lib/pokemon/tieRate'
import type { Ties } from '../birmingham/useMeta'

/** Which share of ties the odds use and where it comes from, or why there are no odds yet. */
export function TieNote({ ties, className = 'text-xs text-muted' }: { ties: Ties; className?: string }) {
  if (ties.state === 'none') return <p className={className}>Sin empates.</p>
  if (ties.source) return <p className={className}>{tieText(ties.source)}.</p>
  if (ties.state === 'loading')
    return (
      <p className={`${className} flex items-center gap-1.5`}>
        <Loader2 className="size-3.5 animate-spin" /> Cargando la tasa real de empates…
      </p>
    )
  if (ties.state === 'short') return <p className={className}>Aún no hay partidas suficientes para saber cuántas acaban en empate: no se calculan probabilidades a BO3.</p>
  return (
    <p className={className}>
      No se ha podido cargar la tasa real de empates.{' '}
      <button type="button" className="font-medium text-accent hover:underline pointer-coarse:min-h-11" onClick={ties.retry}>
        Reintentar
      </button>
    </p>
  )
}
