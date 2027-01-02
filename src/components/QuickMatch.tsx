import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import type { MetaFile } from '../lib/pokemon/meta'
import { BirminghamProvider } from '../views/birmingham/context'
import { QuickLog } from '../views/birmingham/QuickLog'
import { loadMeta } from '../views/birmingham/useMeta'
import { MatchModal } from '../views/pokemon/MatchModal'
import { Button, Modal } from './ui'

/** The quick log of a TCG game outside Road to Birmingham: brings the metagame it needs, or offers the long form. */
export function QuickMatch({ onClose }: { onClose: () => void }) {
  const [file, setFile] = useState<MetaFile | null>(null)
  const [failed, setFailed] = useState(false)
  /** Number that changes to start a blank long form again. */
  const [full, setFull] = useState<number | null>(null)
  const load = useCallback(() => {
    setFailed(false)
    loadMeta().then(setFile, () => setFailed(true))
  }, [])
  useEffect(load, [load])

  if (full !== null) return <MatchModal key={full} game="tcg" match={null} onClose={onClose} onSaved={(another) => (another ? setFull(full + 1) : onClose())} />
  if (file)
    return (
      <BirminghamProvider file={file}>
        <QuickLog onClose={onClose} onFullForm={() => setFull(0)} />
      </BirminghamProvider>
    )
  return (
    <Modal open wide dirty={false} onClose={onClose} title="Registro rápido">
      {failed ? (
        <div className="space-y-3 text-sm">
          <p>No se ha podido cargar el metajuego, que trae la lista de rivales.</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={load}>Reintentar</Button>
            <Button variant="primary" onClick={() => setFull(0)}>
              Formulario completo
            </Button>
          </div>
        </div>
      ) : (
        <p role="status" className="flex items-center gap-2 text-sm text-muted">
          <Loader2 className="size-4 animate-spin" /> Cargando el metajuego…
        </p>
      )}
    </Modal>
  )
}
