import { useEffect, useMemo, useRef, useState } from 'react'
import { ImageDown, Loader2, Share2 } from 'lucide-react'
import { Button, Modal } from '../../components/ui'
import { fromDateKey } from '../../lib/dates'
import { fmtDate } from '../../lib/format'
import { cutRecord, drawRun, loadFonts, loadIcons, runSections } from '../../lib/pokemon/runImage'
import { owpText, runSummary } from '../../lib/pokemon/runSummary'
import { owpRuleOf } from '../../lib/pokemon/phases'
import type { Gate } from '../../lib/pokemon/simulate'
import { recordText, swissRecord } from '../../lib/pokemon/stats'
import { CATEGORY_LABELS, placementLabel } from '../../lib/pokemon/structure'
import { parseTeam } from '../../lib/pokemon/team'
import type { TcgDeck, Tournament, TournamentRound, VgcTeam } from '../../lib/types'
import { useToast } from '../../state/toast'
import { ARCHETYPE, slugName, speciesOf } from './data'

/** Export the run of a tournament as a PNG: preview, download and share. */
export function RunExport({ tournament: t, rounds, gates, deck, team, onClose }: { tournament: Tournament; rounds: TournamentRound[]; gates: Gate[]; deck: TcgDeck | null; team: VgcTeam | null; onClose: () => void }) {
  const toast = useToast()
  const [image, setImage] = useState<{ file: File; url: string } | null>(null)
  const [missing, setMissing] = useState(false)
  const tcg = t.game === 'tcg'

  const { head, sections } = useMemo(() => {
    const cut = cutRecord(rounds)
    const place = placementLabel(t)
    return {
      head: {
        title: t.name,
        subtitle: `${fmtDate(fromDateKey(t.date), { day: 'numeric', month: 'long', year: 'numeric' })} · ${CATEGORY_LABELS[t.category]}`,
        deck: deck?.name ?? team?.name ?? '',
        icons: deck ? deck.icons.slice(0, 2) : team ? parseTeam(team.paste).mons.map((m) => speciesOf(m.species).slug) : [],
        record: recordText(swissRecord(rounds)),
        // Only when every opponent's final record is noted: an estimate has no place in a picture to share.
        owp: ((s) => (s.owp !== null && !s.approx ? owpText(s.owp) : ''))(runSummary(rounds, gates, owpRuleOf(t))),
        result: [place, cut && `Top Cut ${cut}`].filter(Boolean).join(' · '),
      },
      sections: runSections(t, rounds, (r) => {
        if (!tcg) {
          const mons = r.opponent_pokemon.filter((p) => p.species)
          return { name: mons.length ? '' : 'Sin Pokémon registrados', icons: mons.map((p) => speciesOf(p.species).slug) }
        }
        const name = r.opponent_deck_name || ARCHETYPE.get(r.opponent_archetype)?.name || r.opponent_icons.map(slugName).join(' ')
        return { name: name || 'Mazo sin identificar', icons: r.opponent_icons.length ? r.opponent_icons.slice(0, 2) : ['substitute'] }
      }),
    }
  }, [t, rounds, gates, deck, team, tcg])

  // Drawn once per opening: a sync in the background must not restart the preview.
  const input = useRef({ head, sections })
  useEffect(() => {
    let live = true
    let url = ''
    void (async () => {
      const { head, sections } = input.current
      const slugs = [...head.icons, ...sections.flatMap((s) => s.rows.flatMap((r) => r.icons))]
      const [icons] = await Promise.all([loadIcons(slugs), loadFonts()])
      const canvas = document.createElement('canvas')
      drawRun(canvas, head, sections, icons, tcg)
      const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'))
      if (!live) return
      if (!blob) throw new Error('canvas')
      url = URL.createObjectURL(blob)
      setMissing([...icons].some(([slug, img]) => !img && slug !== 'substitute'))
      setImage({ url, file: new File([blob], `${`Run - ${head.title}`.replace(/[\\/:*?"<>|]/g, '').slice(0, 100)}.png`, { type: 'image/png' }) })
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
      dirty={false}
      title="Run en imagen"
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
          <img src={image.url} alt={`Run de ${t.name}: ${head.record}`} className="mx-auto max-h-[65dvh] max-w-full rounded-lg border border-line" />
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
