import { useEffect, useRef, useState } from 'react'
import { ImageDown, Loader2, Share2 } from 'lucide-react'
import { Button, Modal } from '../../components/ui'
import { fmtDate } from '../../lib/format'
import { deckStatsOf, drawDeckStats, type DeckStatsData } from '../../lib/pokemon/deckStatsImage'
import { versionTag } from '../../lib/pokemon/family'
import { loadFonts, loadIcons } from '../../lib/pokemon/runImage'
import { matchesOf } from '../../lib/pokemon/stats'
import type { TcgDeck } from '../../lib/types'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'
import { ARCHETYPE, slugName } from './data'

/**
 * Results of a deck as a PNG to pass on to a testing partner: preview, download and share.
 * `only`: ids of the games to count (e.g. what the Road to Birmingham filters show), with `scope` saying which.
 */
export function DeckStatsExport({ deck, onClose, only, scope }: { deck: TcgDeck; onClose: () => void; only?: ReadonlySet<string>; scope?: string }) {
  const toast = useToast()
  const { data } = useData()
  const [image, setImage] = useState<{ file: File; url: string } | null>(null)
  const [missing, setMissing] = useState(false)

  // Built once per opening: a sync in the background must not restart the preview.
  const input = useRef<DeckStatsData | null>(null)
  if (!input.current) {
    const keep = <T extends { id: string }>(rows: T[]) => (only ? rows.filter((r) => only.has(r.id)) : rows)
    const ms = matchesOf(data.tournaments, keep(data.tournament_rounds), keep(data.pokemon_matches)).filter((m) => m.t.deck_id === deck.id && m.t.game === 'tcg')
    input.current = {
      title: deck.name,
      subtitle: [deck.format, deck.version ? versionTag(deck) : '', scope ?? '', `a ${fmtDate(new Date(), { day: 'numeric', month: 'short', year: 'numeric' })}`].filter(Boolean).join(' · '),
      icons: deck.icons,
      changes: deck.version ? deck.changelog : '',
      ...deckStatsOf(ms, (r) => {
        const name = r.opponent_deck_name || ARCHETYPE.get(r.opponent_archetype)?.name || r.opponent_icons.map(slugName).join(' ')
        return { name: name || 'Mazo sin identificar', icons: r.opponent_icons.length ? r.opponent_icons.slice(0, 2) : ['substitute'] }
      }),
    }
  }

  useEffect(() => {
    let live = true
    let url = ''
    void (async () => {
      const d = input.current!
      const [icons] = await Promise.all([loadIcons([...d.icons.slice(0, 2), ...d.rivals.flatMap((r) => r.icons)]), loadFonts()])
      const canvas = document.createElement('canvas')
      drawDeckStats(canvas, d, icons)
      const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'))
      if (!live) return
      if (!blob) throw new Error('canvas')
      url = URL.createObjectURL(blob)
      setMissing([...icons].some(([slug, img]) => !img && slug !== 'substitute'))
      setImage({ url, file: new File([blob], `${`Estadísticas - ${d.title}`.replace(/[\\/:*?"<>|]/g, '').slice(0, 100)}.png`, { type: 'image/png' }) })
    })().catch(() => {
      if (!live) return
      toast('error', 'No se ha podido crear la imagen.')
      onClose()
    })
    return () => {
      live = false
      if (url) URL.revokeObjectURL(url)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const canShare = !!image && !!navigator.canShare?.({ files: [image.file] })
  function download() {
    if (!image) return
    const a = document.createElement('a')
    a.href = image.url
    a.download = image.file.name
    a.click()
  }
  async function share() {
    try {
      await navigator.share({ files: [image!.file] })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast('error', 'No se ha podido compartir: descarga la imagen.')
    }
  }

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title="Estadísticas del mazo"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cerrar
          </Button>
          {canShare && (
            <Button onClick={() => void share()}>
              <Share2 className="size-4" /> Compartir
            </Button>
          )}
          <Button variant="primary" disabled={!image} onClick={download}>
            <ImageDown className="size-4" /> Descargar
          </Button>
        </>
      }
    >
      {image ? (
        <>
          <img src={image.url} alt={`Estadísticas de ${deck.name}`} className="mx-auto max-h-[65dvh] max-w-full rounded-lg border border-line" />
          {missing && <p className="mt-2 text-center text-xs text-muted">Algún icono no se ha podido descargar. Cierra y vuelve a abrir para reintentarlo.</p>}
        </>
      ) : (
        <p className="flex min-h-40 items-center justify-center gap-2 text-sm text-muted" role="status">
          <Loader2 className="size-4 animate-spin" /> Creando la imagen…
        </p>
      )}
    </Modal>
  )
}
