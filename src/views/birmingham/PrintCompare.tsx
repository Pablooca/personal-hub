import { useEffect, useState } from 'react'
import { ExternalLink, Loader2 } from 'lucide-react'
import { Modal, cx } from '../../components/ui'
import type { CardRow, PrintRow } from '../../lib/pokemon/archetypeStudy'
import { fetchByNumber, image, type ApiCard } from '../pokemon/cards'
import { pct } from './shared'

const limitlessCard = (p: Pick<PrintRow, 'set' | 'number'>) => `https://limitlesstcg.com/cards/${p.set}/${p.number}`

/** "MEG 76 · 87 %": the exact print, so a list can be built card by card. */
export function PrintChips({ row, onOpen }: { row: CardRow; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="mt-0.5 flex flex-wrap items-center gap-1 text-left pointer-coarse:min-h-11" title="Comparar versiones">
      {row.prints.slice(0, 3).map((p) => (
        <span key={`${p.set}${p.number}`} className={cx('num rounded border px-1 text-[10px] leading-4', row.prints.length > 1 ? 'border-accent/40 text-fg' : 'border-line text-muted')}>
          {p.set} {p.number}
          {row.prints.length > 1 && <span className="text-muted"> · {pct(p.share * 100, 0)}</span>}
        </span>
      ))}
      {row.prints.length > 3 && <span className="text-[10px] text-faint">+{row.prints.length - 3}</span>}
    </button>
  )
}

type Loaded = { p: PrintRow; card: ApiCard | null | undefined }

/** What tells two prints apart in play: HP, abilities, attacks and (Trainers/Energy) the effect. */
const signature = (c: ApiCard) =>
  JSON.stringify([c.hp ?? null, (c.abilities ?? []).map((a) => [a.name, a.effect]), (c.attacks ?? []).map((a) => [a.name, String(a.damage ?? ''), a.cost?.length ?? 0, a.effect ?? '']), c.effect ?? '', c.retreat ?? null])

/** Every print of a card side by side, with how often each one is played. */
export function PrintCompare({ row, best, onClose }: { row: CardRow; best: CardRow | null; onClose: () => void }) {
  const [cards, setCards] = useState<Loaded[]>(() => row.prints.map((p) => ({ p, card: undefined })))
  useEffect(() => {
    let stop = false
    row.prints.forEach((p, i) =>
      fetchByNumber('en', p.set, p.number)
        .catch(() => null)
        .then((card) => !stop && setCards((cs) => cs.map((x, j) => (j === i ? { ...x, card } : x)))),
    )
    return () => {
      stop = true
    }
  }, [row])

  const known = cards.filter((c) => c.card)
  const done = cards.every((c) => c.card !== undefined)
  const same = known.length === cards.length && new Set(known.map((c) => signature(c.card!))).size === 1
  const bestShare = (p: PrintRow) => best?.prints.find((x) => x.set === p.set && x.number === p.number)?.share ?? null
  const top = best ? [...best.prints].sort((a, b) => b.share - a.share)[0] : null

  return (
    <Modal open dirty={false} onClose={onClose} title={`${row.name} · ${row.prints.length === 1 ? 'versión jugada' : `${row.prints.length} versiones`}`}>
      <div className="space-y-4">
        {row.prints.length > 1 && (
          <p className={cx('rounded-lg border p-3 text-sm', !done ? 'border-line text-muted' : same ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-amber-500/40 bg-amber-500/5')}>
            {!done ? (
              'Comparando el texto de cada versión…'
            ) : same ? (
              <>
                <b>Reimpresiones con el mismo texto:</b> en partida funcionan igual, usa la que tengas.
              </>
            ) : known.length < cards.length ? (
              <>No hay datos de todas las versiones en TCGdex: compáralas en Limitless con los enlaces.</>
            ) : (
              <>
                <b>Son cartas distintas</b> (cambian los PS, la habilidad o los ataques). {top && <>Entre las listas que pasaron a Day 2 o al Top la más usada es <b className="num">{top.set} {top.number}</b> ({pct(top.share * 100, 0)}).</>} Algunas listas juegan las dos.
              </>
            )}
          </p>
        )}
        <div className={cx('grid gap-4', cards.length > 1 && 'sm:grid-cols-2')}>
          {cards.map(({ p, card }) => (
            <div key={`${p.set}${p.number}`} className="min-w-0 space-y-2 rounded-xl border border-line p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="num font-semibold">
                  {p.set} {p.number}
                </span>
                <a href={limitlessCard(p)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-muted hover:text-fg pointer-coarse:min-h-11">
                  Limitless <ExternalLink className="size-3" />
                </a>
              </div>
              <p className="text-xs text-muted">
                En el <b className="num text-fg">{pct(p.share * 100, 0)}</b> de las listas que juegan {row.name} (normalmente {p.mode}
                {p.mode === 1 ? ' copia' : ' copias'})
                {bestShare(p) !== null && (
                  <>
                    {' '}
                    · <span className="num">{pct(bestShare(p)! * 100, 0)}</span> en Day 2 / Top
                  </>
                )}
              </p>
              {card === undefined ? (
                <div className="grid aspect-[63/88] place-items-center rounded-lg bg-surface-2">
                  <Loader2 className="size-5 animate-spin text-muted" />
                </div>
              ) : card ? (
                <>
                  {image(card.image, 'high') && <img src={image(card.image, 'high')!} alt={`${card.name} ${p.set} ${p.number}`} className="mx-auto w-full max-w-60 rounded-lg" />}
                  <CardText card={card} />
                </>
              ) : (
                <p className="rounded-lg bg-surface-2 p-3 text-xs text-muted">TCGdex aún no tiene esta carta. Mírala en Limitless.</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  )
}

function CardText({ card }: { card: ApiCard }) {
  return (
    <div className="space-y-1.5 text-xs">
      {card.hp && (
        <p>
          <b className="num">{card.hp} PS</b>
          {card.stage && <span className="text-muted"> · {card.stage}</span>}
          {card.evolveFrom && <span className="text-muted"> · evoluciona de {card.evolveFrom}</span>}
          {card.retreat !== undefined && <span className="text-muted"> · retirada {card.retreat}</span>}
        </p>
      )}
      {(card.abilities ?? []).map((a, i) => (
        <p key={`a${i}`}>
          <b>{a.name}</b> <span className="text-muted">({a.type ?? 'Habilidad'})</span>: {a.effect}
        </p>
      ))}
      {(card.attacks ?? []).map((a, i) => (
        <p key={`t${i}`}>
          <span className="num text-muted">[{a.cost?.length ?? 0}]</span> <b>{a.name}</b>
          {a.damage !== undefined && a.damage !== '' && <b className="num"> {a.damage}</b>}
          {a.effect && <span className="text-muted">: {a.effect}</span>}
        </p>
      ))}
      {card.effect && !card.attacks?.length && <p className="text-muted">{card.effect}</p>}
    </div>
  )
}
