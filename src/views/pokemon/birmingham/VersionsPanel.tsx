import { useMemo, useState } from 'react'
import { GitBranch } from 'lucide-react'
import { Badge, Card, Empty, Field, cx } from '../../../components/ui'
import { families, versionTag } from '../../../lib/pokemon/family'
import { day2, type MetaFile, type MetaScope } from '../../../lib/pokemon/meta'
import { matchesOf } from '../../../lib/pokemon/stats'
import type { TcgDeck } from '../../../lib/types'
import { useData } from '../../../state/data'
import { changelogOf } from '../Decks'
import { DeckIcons } from '../parts'
import { DeckSelect } from './Day2Panel'
import { personal, pct, rec3Text } from './shared'

/** Version trees of my lists and a side-by-side comparison of two versions. */
export function VersionsPanel({ file, meta }: { file: MetaFile; meta: MetaScope }) {
  const { data } = useData()
  const groups = useMemo(() => families(data.tcg_decks).sort((a, b) => b.length - a.length), [data.tcg_decks])
  const firstFamily = groups.find((g) => g.length > 1)
  const [a, setA] = useState(firstFamily?.at(-2)?.id ?? data.tcg_decks[0]?.id ?? '')
  const [b, setB] = useState(firstFamily?.at(-1)?.id ?? data.tcg_decks[1]?.id ?? '')
  const ms = useMemo(() => matchesOf(data.tournaments, data.tournament_rounds, data.pokemon_matches), [data.tournaments, data.tournament_rounds, data.pokemon_matches])

  if (!data.tcg_decks.length) return <Empty icon={<GitBranch className="size-6 text-faint" />}>Registra tus listas en Mazos. Al crear una, te preguntará si es una versión nueva de otra.</Empty>
  const A = data.tcg_decks.find((d) => d.id === a) ?? null
  const B = data.tcg_decks.find((d) => d.id === b) ?? null

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((g) => (
          <Card key={g[0].id} title={<span className="flex items-center gap-2"><DeckIcons icons={g[0].icons} size={22} /> {g[0].name.replace(/\s*·?\s*v\d+$/i, '')}</span>} action={g.length > 1 ? <Badge>{g.length} versiones</Badge> : undefined}>
            <ol className="space-y-2">
              {g.map((d, i) => {
                const p = personal(file, ms, new Set([d.id]))
                const tot = { w: p.bo1.w + p.bo3.w, t: p.bo1.t + p.bo3.t, l: p.bo1.l + p.bo3.l }
                return (
                  <li key={d.id} className={cx('relative pl-4', i > 0 && 'before:absolute before:top-0 before:left-1 before:h-full before:border-l before:border-line-strong')}>
                    <span className="absolute top-1.5 left-0 size-2.5 rounded-full bg-accent" />
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="min-w-0 truncate text-sm font-semibold">
                        {versionTag(d) || 'Sin versión'} · {d.name}
                      </span>
                      <span className="num shrink-0 text-xs text-muted">{p.games ? rec3Text(tot) : 'sin partidas'}</span>
                    </div>
                    {d.changelog && <p className="text-xs text-muted">{d.changelog}</p>}
                  </li>
                )
              })}
            </ol>
          </Card>
        ))}
      </div>

      <Card title="Comparar versiones">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Versión A">
            <DeckSelect decks={data.tcg_decks} value={a} onChange={setA} />
          </Field>
          <Field label="Versión B">
            <DeckSelect decks={data.tcg_decks} value={b} onChange={setB} />
          </Field>
        </div>
        {A && B && A.id !== B.id && <Compare file={file} meta={meta} a={A} b={B} ms={ms} />}
      </Card>
    </div>
  )
}

function Compare({ file, meta, a, b, ms }: { file: MetaFile; meta: MetaScope; a: TcgDeck; b: TcgDeck; ms: ReturnType<typeof matchesOf> }) {
  const sides = [a, b].map((d) => {
    const p = personal(file, ms, new Set([d.id]))
    const arch = meta.decks.find((x) => x.id === d.archetype) ?? null
    const r = arch ? day2(file, meta, arch, p.byRival) : null
    return { d, p, r }
  })
  const top = meta.decks.slice(0, 10)
  const diff = changelogOf(a.list_text, b.list_text)
  return (
    <div className="mt-4 space-y-3">
      <div className="num grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-x-3 text-sm">
        <span />
        {sides.map(({ d }) => (
          <span key={d.id} className="truncate text-right font-semibold">
            {versionTag(d) || d.name}
          </span>
        ))}
        <Row label="BO1" values={sides.map((s) => (s.p.bo1.w + s.p.bo1.l + s.p.bo1.t ? rec3Text(s.p.bo1) : '—'))} />
        <Row label="BO3" values={sides.map((s) => (s.p.bo3.w + s.p.bo3.l + s.p.bo3.t ? rec3Text(s.p.bo3) : '—'))} />
        <Row label="Winrate esperado vs campo" values={sides.map((s) => (s.r ? pct(s.r.fieldWin) : 'falta arquetipo'))} />
        <Row label="Probabilidad de Day 2" values={sides.map((s) => (s.r ? pct(s.r.chance * 100) : '—'))} best={sides.every((s) => s.r) ? (sides[0].r!.chance >= sides[1].r!.chance ? 0 : 1) : null} />
      </div>
      <div>
        <span className="label">Contra los 10 más jugados (esperado, con tus partidas)</span>
        <ul className="divide-y divide-line rounded-lg border border-line">
          {top.map((t) => (
            <li key={t.id} className="num grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-x-3 px-3 py-1 text-sm">
              <span className="flex min-w-0 items-center gap-1.5">
                <DeckIcons icons={t.icons} size={20} /> <span className="truncate">{t.name}</span>
              </span>
              {sides.map(({ d, p, r }) => {
                const x = r?.rivals.find((y) => y.deck.id === t.id)
                const mine = p.byRival.get(t.id)
                return (
                  <span key={d.id} className="text-right">
                    {x ? pct((x.o.win + x.o.tie / 3) * 100, 0) : '—'}
                    {mine && <span className="ml-1 text-[11px] text-muted">({rec3Text(mine)})</span>}
                  </span>
                )
              })}
            </li>
          ))}
        </ul>
      </div>
      <p className="text-sm">
        <span className="font-semibold">Cartas de A a B:</span> <span className="text-muted">{diff || 'las listas son iguales'}</span>
      </p>
    </div>
  )
}

function Row({ label, values, best = null }: { label: string; values: string[]; best?: number | null }) {
  return (
    <>
      <span className="border-t border-line py-1 text-muted">{label}</span>
      {values.map((v, i) => (
        <span key={i} className={cx('border-t border-line py-1 text-right', best === i && 'font-semibold text-emerald-700 dark:text-emerald-400')}>
          {v}
        </span>
      ))}
    </>
  )
}
