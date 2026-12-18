import { useEffect, useMemo, useRef, useState } from 'react'
import { ImageDown, Loader2, Share2 } from 'lucide-react'
import { Button, Modal } from '../../components/ui'
import { fromDateKey } from '../../lib/dates'
import { fmtDate } from '../../lib/format'
import { printKey } from '../../lib/pokemon/collection'
import { DECK_SECTIONS, parseDeck, type DeckSection } from '../../lib/pokemon/deck'
import { drawDeck, type DeckImageSection } from '../../lib/pokemon/deckImage'
import { load, loadFonts, loadIcons, type Icon } from '../../lib/pokemon/runImage'
import type { TcgDeck, Tournament } from '../../lib/types'
import { useToast } from '../../state/toast'
import { image as cardImage, usePrints } from './cards'
import { META } from './data'

const TITLE: Record<DeckSection, string> = { pokemon: 'Pokémon', trainer: 'Entrenadores', energy: 'Energías' }

/** Export the deck played in a tournament as a PNG, like Limitless: preview, download and share. */
export function DeckExport({ deck, tournament: t, onClose }: { deck: TcgDeck; tournament: Tournament; onClose: () => void }) {
  const toast = useToast()
  const [file, setFile] = useState<{ file: File; url: string } | null>(null)
  const [missing, setMissing] = useState(false)
  const parsed = useMemo(() => parseDeck(deck.list_text, META.aceSpecs), [deck.list_text])
  const { prints, loading } = usePrints(parsed.cards)

  // Ready when every print is known, or once the lookup has run its course (some may not exist).
  const sawLoading = useRef(false)
  if (loading) sawLoading.current = true
  const ready = parsed.cards.filter((c) => c.set).every((c) => prints.has(printKey(c.set, c.number))) || (sawLoading.current && !loading)

  const started = useRef(false)
  useEffect(() => {
    if (!ready || started.current) return
    started.current = true
    let live = true
    let url = ''
    void (async () => {
      const urls = new Map<string, string>()
      for (const c of parsed.cards) {
        const u = c.set ? cardImage(prints.get(printKey(c.set, c.number))?.image, 'low') : null
        if (u) urls.set(`${c.set}-${c.number}`, u)
      }
      const cardImgs = new Map<string, Icon>(await Promise.all([...urls].map(async ([k, u]): Promise<[string, Icon]> => [k, await load(u).catch(() => null)])))
      const [icons] = await Promise.all([loadIcons(deck.icons.slice(0, 2)), loadFonts()])
      let lost = 0
      const sections: DeckImageSection[] = DECK_SECTIONS.map((s) => ({
        title: TITLE[s],
        total: parsed.counts[s],
        cards: parsed.cards
          .filter((c) => c.section === s)
          .map((c) => {
            const img = cardImgs.get(`${c.set}-${c.number}`) ?? null
            if (!img) lost++
            return { name: c.name, count: c.count, img }
          }),
      })).filter((s) => s.cards.length)
      const canvas = document.createElement('canvas')
      drawDeck(canvas, { name: deck.name, subtitle: `${t.name} · ${fmtDate(fromDateKey(t.date), { day: 'numeric', month: 'long', year: 'numeric' })}`, icons: deck.icons }, sections, icons)
      const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'))
      if (!live) return
      if (!blob) throw new Error('canvas')
      url = URL.createObjectURL(blob)
      setMissing(lost > 0)
      setFile({ url, file: new File([blob], `${`Mazo - ${deck.name}`.replace(/[\\/:*?"<>|]/g, '').slice(0, 100)}.png`, { type: 'image/png' }) })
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
  }, [ready])

  const canShare = !!file && !!navigator.canShare?.({ files: [file.file] })
  function download() {
    if (!file) return
    const a = document.createElement('a')
    a.href = file.url
    a.download = file.file.name
    a.click()
  }
  async function share() {
    try {
      await navigator.share({ files: [file!.file] })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast('error', 'No se ha podido compartir: descarga la imagen.')
    }
  }

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title="Mazo en imagen"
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
          <Button variant="primary" disabled={!file} onClick={download}>
            <ImageDown className="size-4" /> Descargar
          </Button>
        </>
      }
    >
      {file ? (
        <>
          <img src={file.url} alt={`Mazo ${deck.name}`} className="mx-auto max-h-[65dvh] max-w-full rounded-lg border border-line" />
          {missing && <p className="mt-2 text-center text-xs text-muted">Alguna carta no se ha podido descargar y sale solo con su nombre. Cierra y vuelve a abrir para reintentarlo.</p>}
        </>
      ) : (
        <p className="flex min-h-40 items-center justify-center gap-2 text-sm text-muted" role="status">
          <Loader2 className="size-4 animate-spin" /> Creando la imagen…
        </p>
      )}
    </Modal>
  )
}
