import { useMemo, useState } from 'react'
import { GitBranch } from 'lucide-react'
import { Badge, Button, Card, Empty, cx } from '../../components/ui'
import prevo from '../../data/pokemon/prevo.json'
import { basicOpening, expectedMulligans, prizedAll, prizedAny, seenByKept } from '../../lib/pokemon/consistency'
import { parseDeck, type DeckCard } from '../../lib/pokemon/deck'
import { families, versionTag } from '../../lib/pokemon/family'
import { diffLists } from '../../lib/pokemon/season'
import { rate3 } from '../../lib/pokemon/training'
import type { TcgDeck } from '../../lib/types'
import { useData } from '../../state/data'
import { META } from '../pokemon/data'
import { DeckIcons } from '../pokemon/parts'
import { useBirmingham } from './context'
import { pct, rec3Text } from './shared'
import { DeckSelect, deckLabel } from './ui'

const PREVO = prevo as Record<string, string>
const parse = (t: string) => parseDeck(t, META.aceSpecs)
const speciesKey = (name: string) =>
  name
    .replace(/^[\w.]+'s\s+/, '')
    .replace(/\s+(ex|V|VSTAR|VMAX)$/i, '')
    .replace(/^Mega\s+/i, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
/** A Pokémon card is taken as Basic when its species does not evolve from another one. */
export const isBasicCard = (c: DeckCard) => c.section === 'pokemon' && !PREVO[speciesKey(c.name)]

/** Deck lab: version trees with visual diffs, consistency maths and a side-by-side comparison. */
export function LabPanel() {
  const { data } = useData()
  const { deckId } = useBirmingham()
  const groups = useMemo(() => families(data.tcg_decks).sort((a, b) => b.length - a.length), [data.tcg_decks])
  const fam = groups.find((g) => g.some((d) => d.id === deckId)) ?? groups[0]
  const [a, setA] = useState(fam?.at(-2)?.id ?? data.tcg_decks[0]?.id ?? '')
  const [b, setB] = useState(fam?.at(-1)?.id ?? data.tcg_decks[1]?.id ?? '')
  const [focus, setFocus] = useState(deckId)
  if (!data.tcg_decks.length) return <Empty icon={<GitBranch className="size-6 text-faint" />}>Registra tus listas en Pokémon → Mazos. Al crear una, te preguntará si es una versión nueva de otra.</Empty>
  const A = data.tcg_decks.find((d) => d.id === a) ?? null
  const B = data.tcg_decks.find((d) => d.id === b) ?? null
  const F = data.tcg_decks.find((d) => d.id === focus) ?? data.tcg_decks[0]

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((g) => (
          <FamilyCard key={g[0].id} family={g} onPick={setFocus} focus={F.id} />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Consistency deck={F} onDeck={setFocus} />
        <Card title="Comparar versiones">
          <div className="grid gap-2 sm:grid-cols-2">
            <DeckSelect decks={data.tcg_decks} value={a} onChange={setA} label="Versión A" />
            <DeckSelect decks={data.tcg_decks} value={b} onChange={setB} label="Versión B" />
          </div>
          {A && B && A.id !== B.id && <Compare a={A} b={B} />}
        </Card>
      </div>
    </div>
  )
}

function FamilyCard({ family, onPick, focus }: { family: TcgDeck[]; onPick: (id: string) => void; focus: string }) {
  const { evaluate } = useBirmingham()
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <DeckIcons icons={family[0].icons} size={22} /> {family[0].name.replace(/\s*·?\s*v\d+$/i, '')}
        </span>
      }
      action={family.length > 1 ? <Badge>{family.length} versiones</Badge> : undefined}
    >
      <ol className="space-y-2">
        {family.map((d, i) => {
          const ev = evaluate(d, false)
          const parent = family.find((p) => p.id === d.parent_id)
          const diff = parent ? diffLists(parse(parent.list_text).cards, parse(d.list_text).cards) : []
          return (
            <li key={d.id} className={cx('relative pl-4', i > 0 && 'before:absolute before:-top-2 before:left-1 before:h-[calc(100%+0.5rem)] before:border-l before:border-line-strong')}>
              <span className={cx('absolute top-1.5 left-0 size-2.5 rounded-full', d.id === focus ? 'bg-accent ring-2 ring-accent/30' : 'bg-line-strong')} />
              <button type="button" onClick={() => onPick(d.id)} className="flex w-full items-baseline justify-between gap-2 text-left">
                <span className="min-w-0 truncate text-sm font-semibold">
                  {versionTag(d) || 'Sin versión'} · {d.name}
                </span>
                <span className="num shrink-0 text-xs text-muted">
                  {ev.stats.games ? `${rec3Text(ev.stats.all)} · ${pct(ev.mc.day2 * 100, 0)} D2` : `${pct(ev.mc.day2 * 100, 0)} D2`}
                </span>
              </button>
              {diff.length > 0 && <DiffChips diff={diff} max={8} />}
              {!diff.length && d.changelog && <p className="text-xs text-muted">{d.changelog}</p>}
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

function DiffChips({ diff, max = 99 }: { diff: ReturnType<typeof diffLists>; max?: number }) {
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {diff.slice(0, max).map((x) => {
        const n = x.after - x.before
        return (
          <span key={x.name} className={cx('num rounded px-1.5 py-0.5 text-[11px] font-medium', n > 0 ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300')}>
            {n > 0 ? '+' : '−'}
            {Math.abs(n)} {x.name}
          </span>
        )
      })}
      {diff.length > max && <span className="text-[11px] text-muted">+{diff.length - max} más</span>}
    </div>
  )
}

// ---------------------------------------------------------------- consistency
function Consistency({ deck, onDeck }: { deck: TcgDeck; onDeck: (id: string) => void }) {
  const { data } = useData()
  const p = useMemo(() => parse(deck.list_text), [deck.list_text])
  const [override, setOverride] = useState<Record<string, boolean>>({})
  const [all, setAll] = useState(false)
  const pokemon = p.cards.filter((c) => c.section === 'pokemon')
  const basicOf = (c: DeckCard) => override[c.name] ?? isBasicCard(c)
  const basics = pokemon.filter(basicOf).reduce((a, c) => a + c.count, 0)
  const merged = new Map<string, { name: string; count: number; basic: boolean }>()
  for (const c of p.cards) {
    if (c.section === 'energy') continue
    const m = merged.get(c.name) ?? { name: c.name, count: 0, basic: c.section === 'pokemon' && basicOf(c) }
    m.count += c.count
    merged.set(c.name, m)
  }
  const cards = [...merged.values()].sort((x, y) => y.count - x.count || x.name.localeCompare(y.name))
  const shown = all ? cards : cards.slice(0, 12)
  const open = basicOpening(basics)

  return (
    <Card title="Calculadora de consistencia">
      <div className="mb-3">
        <DeckSelect decks={data.tcg_decks} value={deck.id} onChange={onDeck} />
      </div>
      {!p.valid && <p className="mb-2 text-xs text-amber-600">La lista tiene {p.total} cartas: los cálculos asumen 60.</p>}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-line p-2">
          <div className="eyebrow">Básico en mano inicial</div>
          <div className={cx('num text-xl font-semibold', open < 0.8 ? 'text-rose-600 dark:text-rose-400' : open >= 0.88 ? 'text-emerald-600 dark:text-emerald-400' : '')}>{pct(open * 100)}</div>
          <div className="text-[11px] text-muted">{basics} Básicos</div>
        </div>
        <div className="rounded-lg border border-line p-2">
          <div className="eyebrow">Mulligans por partida</div>
          <div className="num text-xl font-semibold">{expectedMulligans(basics).toLocaleString('es-ES', { maximumFractionDigits: 2 })}</div>
          <div className="text-[11px] text-muted">en 9 rondas BO3 ≈ {Math.round((1 - open) * 9 * 2.5)} manos</div>
        </div>
        <div className="rounded-lg border border-line p-2">
          <div className="eyebrow">Copia única en premios</div>
          <div className="num text-xl font-semibold">{pct(prizedAny(1) * 100, 0)}</div>
          <div className="text-[11px] text-muted">por cada carta a 1</div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_2rem_4rem_4.2rem] gap-x-2 border-b border-line pb-1 text-right text-[11px] text-muted">
        <span className="text-left">Carta</span>
        <span>Copias</span>
        <span title="En la mano inicial (si no es mulligan) más el primer robo">8 cartas</span>
        <span title="Alguna copia en premios / todas">Premios</span>
      </div>
      <ul className="divide-y divide-line">
        {shown.map((c) => {
          const pokemonLine = pokemon.find((x) => x.name === c.name)
          return (
            <li key={c.name} className="num grid grid-cols-[minmax(0,1fr)_2rem_4rem_4.2rem] items-center gap-x-2 py-1 text-right text-sm">
              <span className="flex min-w-0 items-center gap-1.5 text-left">
                <span className="truncate">{c.name}</span>
                {pokemonLine && (
                  <button type="button" onClick={() => setOverride((o) => ({ ...o, [c.name]: !basicOf(pokemonLine) }))} className={cx('shrink-0 rounded px-1 text-[10px]', basicOf(pokemonLine) ? 'bg-accent/15 text-accent' : 'bg-surface-2 text-faint')} title="Pulsa si no es correcto">
                    {basicOf(pokemonLine) ? 'Básico' : 'Evol.'}
                  </button>
                )}
              </span>
              <span>{c.count}</span>
              <span>{pct(seenByKept(c.count, basics, true, c.basic) * 100, 0)}</span>
              <span className={cx(c.count <= 2 && 'text-amber-600 dark:text-amber-400')}>
                {pct(prizedAny(c.count) * 100, 0)}
                {c.count <= 2 && <span className="text-faint"> / {pct(prizedAll(c.count) * 100, c.count === 2 ? 1 : 0)}</span>}
              </span>
            </li>
          )
        })}
      </ul>
      {cards.length > 12 && (
        <Button size="sm" variant="ghost" className="mt-1" onClick={() => setAll((x) => !x)}>
          {all ? 'Ver menos' : `Ver las ${cards.length} cartas`}
        </Button>
      )}
      <p className="mt-2 text-[11px] text-muted">Distribución hipergeométrica sobre 60 cartas. «8 cartas»: probabilidad de ver al menos una copia entre la mano inicial y el primer robo, contando solo manos sin mulligan. «Premios»: alguna copia entre los 6 premios (y, en cartas a 1-2, todas).</p>
    </Card>
  )
}

// ---------------------------------------------------------------- compare
function Compare({ a, b }: { a: TcgDeck; b: TcgDeck }) {
  const { evaluate, meta } = useBirmingham()
  const sides = [evaluate(a, false), evaluate(b, false)]
  const diff = diffLists(parse(a.list_text).cards, parse(b.list_text).cards)
  const basics = [a, b].map((d) => parse(d.list_text).cards.filter(isBasicCard).reduce((s, c) => s + c.count, 0))
  const rows: [string, string[], number | null][] = [
    ['Probabilidad de Day 2', sides.map((s) => pct(s.mc.day2 * 100)), sides[0].mc.day2 >= sides[1].mc.day2 ? 0 : 1],
    ['True Tournament WR', sides.map((s) => pct(s.trueWr)), sides[0].trueWr >= sides[1].trueWr ? 0 : 1],
    ['Partidas', sides.map((s) => `${s.stats.games} (${rec3Text(s.stats.all)})`), null],
    ['WR real', sides.map((s) => pct(rate3(s.stats.all), 0)), null],
    ['Básico en mano inicial', basics.map((n) => pct(basicOpening(n) * 100)), basicOpening(basics[0]) >= basicOpening(basics[1]) ? 0 : 1],
  ]
  return (
    <div className="mt-3 space-y-3">
      <div className="num grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-x-3 text-sm">
        <span />
        {[a, b].map((d) => (
          <span key={d.id} className="truncate text-right font-semibold">
            {deckLabel(d)}
          </span>
        ))}
        {rows.map(([label, values, best]) => (
          <Row key={label} label={label} values={values} best={best} />
        ))}
      </div>
      <div>
        <span className="label">Contra los 8 más jugados (esperado con tus partidas)</span>
        <ul className="divide-y divide-line rounded-lg border border-line">
          {meta.decks.slice(0, 8).map((t) => (
            <li key={t.id} className="num grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-x-3 px-3 py-1 text-sm">
              <span className="flex min-w-0 items-center gap-1.5">
                <DeckIcons icons={t.icons} size={18} /> <span className="truncate">{t.name}</span>
              </span>
              {sides.map((s) => {
                const o = s.outcomes.get(t.id)!
                const mine = s.stats.byRival.get(t.id)
                return (
                  <span key={s.deck.id} className="text-right">
                    {pct((o.win + o.tie / 3) * 100, 0)}
                    {mine && <span className="ml-1 text-[11px] text-muted">({rec3Text(mine)})</span>}
                  </span>
                )
              })}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <span className="label">Cartas de A a B</span>
        {diff.length ? <DiffChips diff={diff} /> : <p className="text-sm text-muted">Las listas son iguales.</p>}
      </div>
    </div>
  )
}

function Row({ label, values, best }: { label: string; values: string[]; best: number | null }) {
  return (
    <>
      <span className="border-t border-line py-1 text-muted">{label}</span>
      {values.map((v, i) => (
        <span key={i} className={cx('border-t border-line py-1 text-right', best === i && 'font-semibold text-emerald-600 dark:text-emerald-400')}>
          {v}
        </span>
      ))}
    </>
  )
}
