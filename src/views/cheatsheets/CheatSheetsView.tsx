import { useEffect, Fragment, useMemo, useState } from 'react'
import { Check, Copy, ExternalLink, FileDown, Search } from 'lucide-react'
import { PageHeader } from '../../components/Shell'
import { Button, Card, Empty, Segmented, cx } from '../../components/ui'
import { CHEATSHEETS, PILLARS, PILLAR_LABELS, inline, parseSheet, splitComment, type Block, type CheatSheet, type Pillar } from '../../data/cheatsheets'
import { cheatsheetPdf } from '../../lib/cheatsheetPdf'
import { router, useRoute } from '../../state/router'
import { CheckItems, ChecklistBar, ChecklistProvider } from './Checklist'

const KEY = 'ph-cheatsheet'
const DETAIL_KEY = 'ph-cheatsheet-detail'
const MAX_ELSEWHERE = 12

function readLanguage() {
  try {
    const id = localStorage.getItem(KEY)
    return CHEATSHEETS.find((s) => s.id === id)?.id ?? CHEATSHEETS[0].id
  } catch {
    return CHEATSHEETS[0].id
  }
}

/** Lower case without accents, so "reduccion" finds "reducción". */
const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

function blockText(b: Block) {
  if (b.type === 'code') return b.code
  if (b.type === 'list' || b.type === 'check') return b.items.join(' ')
  if (b.type === 'table') return [b.head, ...b.rows].flat().join(' ')
  return b.text
}

/** Every section of every sheet with its searchable text. Built once, on the first search. */
let searchIndex: { sheet: CheatSheet; id: string; title: string; text: string }[] | null = null
const allSections = () =>
  (searchIndex ??= CHEATSHEETS.flatMap((sheet) =>
    parseSheet(sheet.source).map((s) => ({ sheet, id: s.id, title: s.title, text: fold(`${s.title}\n${s.blocks.map(blockText).join('\n')}`) })),
  ))

/** The quick view keeps code and tables only; a section with neither stays whole. */
function quick(blocks: Block[]) {
  const kept = blocks.filter((b) => b.type === 'code' || b.type === 'table' || b.type === 'heading')
  return kept.length ? kept : blocks
}

export function CheatSheetsView() {
  const [asked, section] = useRoute().parts
  const language = CHEATSHEETS.find((s) => s.id === asked)?.id ?? readLanguage()
  const [query, setQuery] = useState('')
  const [detail, setDetail] = useState<'quick' | 'full'>(() => {
    try {
      return localStorage.getItem(DETAIL_KEY) === 'full' ? 'full' : 'quick'
    } catch {
      return 'quick'
    }
  })
  const [exporting, setExporting] = useState<'one' | 'all' | null>(null)
  const [failed, setFailed] = useState(false)
  const sheet = CHEATSHEETS.find((s) => s.id === language) ?? CHEATSHEETS[0]
  const sections = useMemo(() => parseSheet(sheet.source), [sheet])

  // An address may ask for a section: `#/chuletas/docker/<section>`.
  useEffect(() => {
    if (!section) return
    const t = setTimeout(() => document.getElementById(`cs-${section}`)?.scrollIntoView())
    return () => clearTimeout(t)
  }, [sheet, section])

  const isReference = sheet.pillar === 'reference'

  function pick(id: string, at?: string) {
    if (id !== language || at) router().navigate({ view: 'cheatsheets', parts: at ? [id, at] : [id] })
    setQuery('')
    setFailed(false)
    try {
      localStorage.setItem(KEY, id)
    } catch {
      /* ignore */
    }
  }

  function pickDetail(value: 'quick' | 'full') {
    setDetail(value)
    try {
      localStorage.setItem(DETAIL_KEY, value)
    } catch {
      /* ignore */
    }
  }

  async function exportPdf(which: 'one' | 'all', sheets: CheatSheet[]) {
    setExporting(which)
    setFailed(false)
    try {
      await cheatsheetPdf(sheets)
    } catch {
      setFailed(true)
    } finally {
      setExporting(null)
    }
  }

  const q = fold(query.trim())
  const shown = q ? sections.filter((s) => fold(`${s.title}\n${s.blocks.map(blockText).join('\n')}`).includes(q)) : sections
  const elsewhere = q ? allSections().filter((s) => s.sheet.id !== sheet.id && s.text.includes(q)) : []

  return (
    <ChecklistProvider sheetId={sheet.id}>
      <PageHeader
        eyebrow={[sheet.title ?? sheet.name, sheet.version].filter(Boolean).join(' · ')}
        title="Cheat Sheets"
        keep
        actions={
          <>
            <Button onClick={() => void exportPdf('all', CHEATSHEETS)} disabled={exporting !== null}>
              {exporting === 'all' ? 'Generando…' : 'Exportar todas'}
            </Button>
            <Button variant="primary" onClick={() => void exportPdf('one', [sheet])} disabled={exporting !== null}>
              <FileDown className="size-4" /> {exporting === 'one' ? 'Generando…' : 'Exportar a PDF'}
            </Button>
          </>
        }
      />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
        {failed && <p className="text-sm text-muted">No se pudo generar el PDF. Recarga la página e inténtalo de nuevo.</p>}
        <Segmented<Pillar>
          value={sheet.pillar}
          onChange={(p) => pick(CHEATSHEETS.find((s) => s.pillar === p)!.id)}
          options={PILLARS.map((p) => ({ value: p, label: PILLAR_LABELS[p] }))}
          className="self-start"
        />
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Ficha">
          {CHEATSHEETS.filter((s) => s.pillar === sheet.pillar).map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={s.id === sheet.id}
              onClick={() => pick(s.id)}
              className={cx('h-8 rounded-lg pointer-coarse:h-11 pointer-coarse:min-w-11 px-3 text-xs font-medium transition', s.id === sheet.id ? 'bg-fg text-bg' : 'text-muted hover:bg-surface-2 hover:text-fg')}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
          <input
            type="search"
            className="field !pl-9"
            placeholder="Buscar en todas las fichas"
            aria-label="Buscar en todas las fichas"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {isReference && !q && (
          <Segmented
            value={detail}
            onChange={pickDetail}
            options={[
              { value: 'quick', label: 'Rápida: código y tablas' },
              { value: 'full', label: 'Completa: con teoría' },
            ]}
            className="self-start"
          />
        )}
        {sheet.pillar === 'checklists' && !q && <ChecklistBar sections={sections} />}

        {!q && (
          <Card title="Índice">
            <div className="grid gap-x-4 sm:grid-cols-2">
              {sections.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  className="py-1 text-left text-sm text-muted hover:text-fg"
                  onClick={() => document.getElementById(`cs-${s.id}`)?.scrollIntoView({ behavior: 'smooth' })}
                >
                  {i + 1}. {s.title}
                </button>
              ))}
            </div>
          </Card>
        )}

        {elsewhere.length > 0 && (
          <Card title={`En otras fichas (${elsewhere.length})`}>
            <div className="grid gap-x-4 sm:grid-cols-2">
              {elsewhere.slice(0, MAX_ELSEWHERE).map((s) => (
                <button key={`${s.sheet.id}-${s.id}`} type="button" className="py-1 text-left text-sm text-muted hover:text-fg" onClick={() => pick(s.sheet.id, s.id)}>
                  <span className="text-faint">{s.sheet.title ?? s.sheet.name} ·</span> {s.title}
                </button>
              ))}
            </div>
          </Card>
        )}
        {shown.length === 0 && elsewhere.length === 0 && <Empty>Ningún apartado coincide con «{query}».</Empty>}
        {shown.map((s) => (
          <div key={`${sheet.id}-${s.id}`} id={`cs-${s.id}`} className="scroll-mt-20">
            <Card title={`${sections.indexOf(s) + 1}. ${s.title}`} bodyClass="flex flex-col gap-3 p-4">
              {(isReference && detail === 'quick' && !q ? quick(s.blocks) : s.blocks).map((b, i) => (
                <BlockView key={i} block={b} section={s.id} />
              ))}
            </Card>
          </div>
        ))}

        {!q && (
          <Card title="Referencias">
            <ul className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
              {sheet.refs.map(([title, url]) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 py-1 text-sm text-muted hover:text-fg">
                    {title} <ExternalLink className="size-3.5 shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </ChecklistProvider>
  )
}

function Rich({ text }: { text: string }) {
  return inline(text).map((span, i) =>
    span.style === 'code' ? (
      <code key={i} className="rounded bg-surface-2 px-1 font-mono text-[0.85em] [overflow-wrap:anywhere]">
        {span.text}
      </code>
    ) : span.style === 'bold' ? (
      <strong key={i} className="font-semibold">
        {span.text}
      </strong>
    ) : (
      span.text
    ),
  )
}

function BlockView({ block, section }: { block: Block; section: string }) {
  if (block.type === 'code') return <CodeBlock code={block.code} lang={block.lang} />
  if (block.type === 'table') return <TableBlock head={block.head} rows={block.rows} />
  if (block.type === 'heading') return <h3 className="text-sm font-semibold">{block.text}</h3>
  if (block.type === 'check') return <CheckItems section={section} items={block.items} render={(text) => <Rich text={text} />} />
  if (block.type === 'list')
    return (
      <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
        {block.items.map((item, i) => (
          <li key={i}>
            <Rich text={item} />
          </li>
        ))}
      </ul>
    )
  return (
    <p className="text-sm leading-relaxed">
      <Rich text={block.text} />
    </p>
  )
}

function TableBlock({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <table className="w-full border-collapse text-left text-xs leading-relaxed hyphens-auto sm:text-sm">
      <thead>
        <tr className="border-b border-line">
          {head.map((cell, i) => (
            <th key={i} className="py-1.5 pr-3 align-bottom font-semibold">
              <Rich text={cell} />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="border-b border-line last:border-0">
            {row.map((cell, j) => (
              <td key={j} className="py-1.5 pr-3 align-top">
                <Rich text={cell} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard not available: the code can still be selected by hand */
    }
  }

  return (
    <div className="relative min-w-0">
      <pre className="scrollbar-thin overflow-x-auto rounded-lg bg-surface-2 p-3 pr-11 font-mono text-xs leading-relaxed">
        <code>
          {code.split('\n').map((line, i) => {
            const [text, comment] = splitComment(lang, line)
            return (
              <Fragment key={i}>
                {i > 0 && '\n'}
                {text}
                {comment && <span className="text-faint">{comment}</span>}
              </Fragment>
            )
          })}
        </code>
      </pre>
      <div className="absolute top-1.5 right-1.5">
        <Button variant="ghost" size="icon" onClick={() => void copy()} aria-label={copied ? 'Copiado' : 'Copiar código'} title="Copiar">
          {copied ? <Check className="size-4 text-emerald-500" /> : <Copy className="size-4" />}
        </Button>
      </div>
    </div>
  )
}
