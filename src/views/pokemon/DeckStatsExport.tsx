import { useEffect, useMemo, useRef, useState } from 'react'
import { ImageDown, Loader2, Share2 } from 'lucide-react'
import { Button, Modal } from '../../components/ui'
import { fmtDate } from '../../lib/format'
import { deckStatsOf, drawDeckStats, type DeckStatsData } from '../../lib/pokemon/deckStatsImage'
import { versionTag } from '../../lib/pokemon/family'
import { loadFonts, loadIcons } from '../../lib/pokemon/runImage'
import { matchesOf, type Match } from '../../lib/pokemon/stats'
import type { TcgDeck } from '../../lib/types'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'
import { ARCHETYPE, slugName } from './data'

const dayText = (day: string) => fmtDate(new Date(`${day}T12:00:00`), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const deckText = (d: TcgDeck) => `${d.name}${d.version && !/\bv\d+$/i.test(d.name) ? ` · ${versionTag(d)}` : ''}`

/**
 * Results of a deck as a PNG to pass on to a testing partner: preview, download and share.
 * `only`: ids of the games to count (e.g. what the Road to Birmingham filters show), with `scope` saying which.
 * Inside, another deck or a single day can be picked; `only` (games of any deck) applies to every deck shown.
 */
export function DeckStatsExport({ deck: start, onClose, only, scope }: { deck: TcgDeck; onClose: () => void; only?: ReadonlySet<string>; scope?: string }) {
  const toast = useToast()
  const { data } = useData()
  const [image, setImage] = useState<{ file: File; url: string } | null>(null)
  const [missing, setMissing] = useState(false)
  const [deckId, setDeckId] = useState(start.id)
  const [day, setDay] = useState('')

  // Games taken once per opening: a sync in the background must not restart the preview.
  const snap = useRef<{ all: Match[]; kept: Match[]; decks: TcgDeck[] } | null>(null)
  if (!snap.current) {
    const tcg = (ms: Match[]) => ms.filter((m) => m.t.game === 'tcg' && m.t.deck_id)
    const keep = <T extends { id: string }>(rows: T[]) => (only ? rows.filter((r) => only.has(r.id)) : rows)
    const all = tcg(matchesOf(data.tournaments, data.tournament_rounds, data.pokemon_matches))
    const kept = tcg(matchesOf(data.tournaments, keep(data.tournament_rounds), keep(data.pokemon_matches)))
    const played = new Set(kept.map((m) => m.t.deck_id))
    snap.current = { all, kept, decks: data.tcg_decks.filter((d) => d.id === start.id || played.has(d.id)) }
  }
  const { all, kept, decks } = snap.current
  const deck = decks.find((d) => d.id === deckId) ?? start
  const filtered = !!only
  const ofDeck = useMemo(() => (filtered ? kept : all).filter((m) => m.t.deck_id === deckId), [all, kept, deckId, filtered])
  const days = useMemo(() => {
    const count = new Map<string, number>()
    for (const m of ofDeck) count.set(m.t.date, (count.get(m.t.date) ?? 0) + 1)
    return [...count].sort((a, b) => b[0].localeCompare(a[0]))
  }, [ofDeck])

  const input = useMemo<DeckStatsData>(() => {
    const ms = day ? ofDeck.filter((m) => m.t.date === day) : ofDeck
    return {
      title: deck.name,
      subtitle: [deck.format, deck.version ? versionTag(deck) : '', filtered && !day ? (scope ?? '') : '', day ? dayText(day) : `a ${fmtDate(new Date(), { day: 'numeric', month: 'short', year: 'numeric' })}`].filter(Boolean).join(' · '),
      icons: deck.icons,
      changes: deck.version ? deck.changelog : '',
      ...deckStatsOf(ms, (r) => {
        const name = r.opponent_deck_name || ARCHETYPE.get(r.opponent_archetype)?.name || r.opponent_icons.map(slugName).join(' ')
        return { name: name || 'Mazo sin identificar', icons: r.opponent_icons.length ? r.opponent_icons.slice(0, 2) : ['substitute'] }
      }),
    }
  }, [deck, day, ofDeck, filtered, scope])

  useEffect(() => {
    let live = true
    let url = ''
    setImage(null)
    void (async () => {
      const d = input
      const [icons] = await Promise.all([loadIcons([...d.icons.slice(0, 2), ...d.rivals.flatMap((r) => r.icons)]), loadFonts()])
      const canvas = document.createElement('canvas')
      drawDeckStats(canvas, d, icons)
      const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'))
      if (!live) return
      if (!blob) throw new Error('canvas')
      url = URL.createObjectURL(blob)
      setMissing([...icons].some(([slug, img]) => !img && slug !== 'substitute'))
      const name = `Estadísticas - ${d.title}${day ? ` - ${day}` : ''}`
      setImage({ url, file: new File([blob], `${name.replace(/[\\/:*?"<>|]/g, '').slice(0, 100)}.png`, { type: 'image/png' }) })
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
  }, [input])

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
      <div className="mb-3 grid gap-2 sm:grid-cols-2">
        <select className="field h-9 min-w-0 text-sm pointer-coarse:h-11" aria-label="Mazo" value={deckId} onChange={(e) => (setDeckId(e.target.value), setDay(''))}>
          {decks.map((d) => (
            <option key={d.id} value={d.id}>
              {deckText(d)}
            </option>
          ))}
        </select>
        <select className="field h-9 min-w-0 text-sm pointer-coarse:h-11" aria-label="Día" value={day} onChange={(e) => setDay(e.target.value)}>
          <option value="">{filtered && scope ? `Todos los días (${scope})` : 'Todos los días'}</option>
          {days.map(([d, n]) => (
            <option key={d} value={d}>
              {dayText(d)} · {n} {n === 1 ? 'partida' : 'partidas'}
            </option>
          ))}
        </select>
      </div>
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
