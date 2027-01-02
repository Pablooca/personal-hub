import { useMemo, useState } from 'react'
import { FileDown, Loader2 } from 'lucide-react'
import { Button, Field, Modal } from '../../components/ui'
import { toDateKey } from '../../lib/dates'
import { printKey } from '../../lib/pokemon/collection'
import { parseDeck } from '../../lib/pokemon/deck'
import { decklistPdf, divisionFor, type Division } from '../../lib/pokemon/decklistPdf'
import type { TcgDeck, Tournament } from '../../lib/types'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'
import { usePrints } from './cards'
import { META } from './data'

/** Personal data for the sheet: kept only in this browser, never sent to the database. */
const PLAYER_KEY = 'ph-decklist-player'
interface Player {
  player: string
  playerId: string
  birth: string
}
const readPlayer = (): Player => {
  try {
    return { player: '', playerId: '', birth: '', ...(JSON.parse(localStorage.getItem(PLAYER_KEY) ?? '{}') as Partial<Player>) }
  } catch {
    return { player: '', playerId: '', birth: '' }
  }
}
/** Play! Pokémon seasons run September to August and are named after the year they end. */
const seasonOf = (date: string) => Number(date.slice(0, 4)) + (Number(date.slice(5, 7)) >= 9 ? 1 : 0)
const placeOf = (t: Tournament) => (t.mode === 'online' ? 'Online' : t.location)

/** Export a deck as the official Play! Pokémon deck list (PDF) for League Challenges and Cups. */
export function DecklistExport({ deck, tournament = null, onClose }: { deck: TcgDeck; tournament?: Tournament | null; onClose: () => void }) {
  const { data } = useData()
  const toast = useToast()
  const today = toDateKey(new Date())
  const parsed = useMemo(() => parseDeck(deck.list_text, META.aceSpecs), [deck.list_text])
  const { prints, loading } = usePrints(parsed.cards)
  const upcoming = useMemo(
    () =>
      data.tournaments
        .filter((t) => t.game === 'tcg' && t.date >= today && t.status !== 'finished' && t.status !== 'dropped')
        .sort((a, b) => Number(b.deck_id === deck.id) - Number(a.deck_id === deck.id) || a.date.localeCompare(b.date)),
    [data.tournaments, today, deck.id],
  )
  const first = tournament ?? upcoming[0] ?? null
  const [p, setP] = useState<Player>(readPlayer)
  const [eventId, setEventId] = useState(first?.id ?? '')
  const [event, setEvent] = useState(first?.name ?? '')
  const [date, setDate] = useState(first?.date ?? today)
  const [location, setLocation] = useState(first ? placeOf(first) : '')
  const [divisionSet, setDivision] = useState<Division | null>(null)
  const [busy, setBusy] = useState(false)
  const division = divisionSet ?? divisionFor(p.birth, seasonOf(date))

  function pickEvent(id: string) {
    setEventId(id)
    const t = data.tournaments.find((x) => x.id === id)
    if (!t) return
    setEvent(t.name)
    setDate(t.date)
    setLocation(placeOf(t))
  }

  async function exportPdf() {
    if (!p.player.trim() || !p.playerId.trim() || !p.birth) return toast('error', 'Rellena tu nombre, tu Player ID y tu fecha de nacimiento.')
    if (!parsed.valid) toast('error', `Ojo: la lista no es legal (${parsed.errors[0]}). Se exporta igualmente.`)
    try {
      localStorage.setItem(PLAYER_KEY, JSON.stringify({ player: p.player.trim(), playerId: p.playerId.trim(), birth: p.birth }))
    } catch {
      /* ignore */
    }
    setBusy(true)
    try {
      const blob = await decklistPdf(parsed, { player: p.player.trim(), playerId: p.playerId.trim(), birth: p.birth, division, event: event.trim(), date, location: location.trim() }, (c) => prints.get(printKey(c.set, c.number))?.reg ?? '')
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Deck list - ${deck.name}${event.trim() ? ` - ${event.trim()}` : ''}.pdf`.replace(/[\\/:*?"<>|]/g, '')
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 5000)
      onClose()
    } catch {
      toast('error', 'No se ha podido generar el PDF.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      dirty={false}
      title={`Lista oficial en PDF · ${deck.name}`}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" disabled={busy} onClick={() => void exportPdf()}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />} Descargar PDF
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-muted">Hoja de registro de mazo de Play! Pokémon, lista para enviar a la tienda. Tus datos se guardan solo en este navegador para la próxima vez.</p>
        <fieldset className="space-y-3">
          <legend className="label">Jugador</legend>
          <Field label="Nombre y apellidos">
            <input className="field" value={p.player} autoComplete="name" onChange={(e) => setP({ ...p, player: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Player ID (Pokémon)">
              <input className="field num" inputMode="numeric" value={p.playerId} onChange={(e) => setP({ ...p, playerId: e.target.value })} />
            </Field>
            <Field label="Fecha de nacimiento">
              <input className="field" type="date" value={p.birth} onChange={(e) => setP({ ...p, birth: e.target.value })} />
            </Field>
          </div>
          <Field label="División">
            <select className="field" value={division} onChange={(e) => setDivision(e.target.value as Division)}>
              <option value="junior">Junior</option>
              <option value="senior">Senior</option>
              <option value="master">Masters</option>
            </select>
          </Field>
        </fieldset>
        <fieldset className="space-y-3">
          <legend className="label">Torneo</legend>
          {upcoming.length > 0 && (
            <Field label="Rellenar desde un torneo próximo">
              <select className="field" value={eventId} onChange={(e) => pickEvent(e.target.value)}>
                <option value="">Escribirlo a mano</option>
                {upcoming.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} · {t.date.slice(8)}/{t.date.slice(5, 7)}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Nombre del torneo">
            <input className="field" value={event} onChange={(e) => setEvent(e.target.value)} placeholder="League Cup …" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Fecha">
              <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Lugar">
              <input className="field" value={location} onChange={(e) => setLocation(e.target.value)} />
            </Field>
          </div>
        </fieldset>
        <p className="text-xs text-muted">
          {parsed.counts.pokemon} Pokémon · {parsed.counts.trainer} Entrenadores · {parsed.counts.energy} Energías
          {loading ? ' · buscando las marcas de regulación…' : ''}
        </p>
      </div>
    </Modal>
  )
}
