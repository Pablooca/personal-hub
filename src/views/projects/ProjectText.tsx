import { Fragment, useState } from 'react'
import { Check, ChevronRight, Copy, Download, ExternalLink, Square, SquareCheck } from 'lucide-react'
import { Badge, cx } from '../../components/ui'
import { blocksOf, isDataSection, linkOf, parseDescription, parseNotes, termOf, type NoteBlock, type NotesSection } from '../../lib/projectText'
import { isHttps } from '../../lib/projectSheets'

/** Text with its web addresses as links (only the secure ones). */
function Linked({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s)»,]+)/g)
  return (
    <>
      {parts.map((p, i) =>
        isHttps(p) ? (
          <a key={i} href={p} target="_blank" rel="noreferrer" className="break-all text-accent hover:underline">
            {p.replace(/^https:\/\//i, '')}
          </a>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  )
}

/** A list item; «Term: explanation» shows the term in bold. */
function Item({ text }: { text: string }) {
  const t = termOf(text)
  if (!t) return <Linked text={text} />
  return (
    <>
      <span className="font-semibold text-fg">{t[0]}:</span> <Linked text={t[1]} />
    </>
  )
}

function CodeLines({ lines }: { lines: string[] }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="group relative">
      <pre className="overflow-x-auto rounded-lg border border-line bg-surface-2 px-3 py-2 pr-9 font-mono text-[12px] leading-relaxed">{lines.join('\n')}</pre>
      <button
        type="button"
        className="absolute top-1.5 right-1.5 rounded-md p-1 text-faint hover:bg-surface hover:text-fg"
        aria-label="Copiar"
        onClick={() => {
          void navigator.clipboard?.writeText(lines.join('\n'))
          setCopied(true)
          setTimeout(() => setCopied(false), 1200)
        }}
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </button>
    </div>
  )
}

function Block({ block }: { block: NoteBlock }) {
  switch (block.kind) {
    case 'ol':
      return (
        <ol className="space-y-2">
          {block.items.map((x, i) => (
            <li key={i} className="flex gap-2.5">
              <span className="num mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[11px] font-semibold text-muted">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <Item text={x} />
              </span>
            </li>
          ))}
        </ol>
      )
    case 'ul':
      return (
        <ul className="space-y-1.5">
          {block.items.map((x, i) => (
            <li key={i} className="flex gap-2">
              <span className="mt-[0.55em] size-1 shrink-0 rounded-full bg-faint" />
              <span className="min-w-0 flex-1">
                <Item text={x} />
              </span>
            </li>
          ))}
        </ul>
      )
    case 'check':
      return (
        <ul className="space-y-1.5">
          {block.items.map((x, i) => (
            <li key={i} className={cx('flex gap-2', x.done && 'text-faint line-through')}>
              {x.done ? <SquareCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : <Square className="mt-0.5 size-4 shrink-0 text-faint" />}
              <span className="min-w-0 flex-1">
                <Linked text={x.text} />
              </span>
            </li>
          ))}
        </ul>
      )
    case 'code':
      return <CodeLines lines={block.lines} />
    case 'p':
      return (
        <p>
          <Linked text={block.text} />
        </p>
      )
  }
}

function Blocks({ lines }: { lines: string[] }) {
  return (
    <div className="space-y-2.5">
      {blocksOf(lines).map((b, i) => (
        <Block key={i} block={b} />
      ))}
    </div>
  )
}

/** The description: its tags, and each part under its heading. */
export function DescriptionView({ text }: { text: string }) {
  if (!text.trim()) return <p className="text-sm text-faint">Sin descripción. Pulsa «Editar» para escribirla.</p>
  const d = parseDescription(text)
  return (
    <div className="space-y-3 text-sm leading-relaxed">
      {d.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {d.tags.map((t) => (
            <Badge key={t} className={t.startsWith('★') ? 'border-accent/50 bg-accent/10 text-accent' : 'border-line text-muted'}>
              {t}
            </Badge>
          ))}
        </div>
      )}
      {d.parts.map((p, i) => (
        <div key={i}>
          {p.heading && <h4 className="eyebrow mb-1">{p.heading.charAt(0) + p.heading.slice(1).toLowerCase()}</h4>}
          <p className="whitespace-pre-line">
            <Linked text={p.text} />
          </p>
        </div>
      ))}
    </div>
  )
}

/** What the data is and where to download it, from the «Datos» sections of the notes. */
export function DataView({ notes }: { notes: string }) {
  const sections = parseNotes(notes).sections.filter((s) => isDataSection(s.title))
  if (!sections.length) return null
  const lines = sections.flatMap((s) => s.lines)
  const secure = (line: string) => {
    const l = linkOf(line)
    return l && isHttps(l.url) ? l : null
  }
  const links = lines.map(secure).filter((l) => l !== null)
  const rest = lines.filter((l) => !secure(l))
  return (
    <div className="space-y-3 text-sm leading-relaxed">
      {rest.some((l) => l.trim()) && <Blocks lines={rest} />}
      {links.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
          {links.map((l) => (
            <li key={l.url}>
              <a href={l.url} target="_blank" rel="noreferrer" className="flex items-start gap-2.5 px-3 py-2 hover:bg-surface-2">
                {/\.(csv|parquet|zip|tgz|gz|json)(\?|$)/i.test(l.url) ? <Download className="mt-0.5 size-4 shrink-0 text-accent" /> : <ExternalLink className="mt-0.5 size-4 shrink-0 text-accent" />}
                <span className="min-w-0 flex-1">
                  <span className="block">{l.label}</span>
                  <span className="block truncate font-mono text-[11px] text-faint">{l.url.replace(/^https?:\/\//, '')}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export const hasData = (notes: string) => parseNotes(notes).sections.some((s) => isDataSection(s.title))

function Section({ section, open, onToggle }: { section: NotesSection; open: boolean; onToggle: () => void }) {
  return (
    <div className="border-b border-line last:border-b-0">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-2 py-2.5 text-left text-sm font-semibold hover:text-accent">
        <ChevronRight className={cx('size-4 shrink-0 text-faint transition-transform', open && 'rotate-90')} />
        <span className="min-w-0 flex-1">{section.title}</span>
        <span className="num text-[11px] font-normal text-faint">{section.lines.filter((l) => /^(\d+[.)]|-)\s/.test(l.trim())).length || ''}</span>
      </button>
      {open && (
        <div className="pb-3 pl-6 text-sm leading-relaxed text-muted">
          <Blocks lines={section.lines} />
        </div>
      )}
    </div>
  )
}

/** The notes: key facts on top, then each section folded (the first one open). Data sections go to their own card. */
export function NotesView({ notes }: { notes: string }) {
  const n = parseNotes(notes)
  const sections = n.sections.filter((s) => !isDataSection(s.title))
  const [open, setOpen] = useState<Set<string>>(() => new Set(sections.slice(0, 1).map((s) => s.title)))
  if (!notes.trim()) return <p className="text-sm text-faint">Sin notas. Pulsa «Editar» para escribirlas (admite Markdown: ## para secciones, - para listas).</p>
  const all = sections.length > 0 && sections.every((s) => open.has(s.title))
  return (
    <div className="space-y-3">
      {n.meta.length > 0 && (
        <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-2">
          {n.meta.map(([k, v]) => (
            <div key={k} className="flex min-w-0 gap-1.5">
              <dt className="shrink-0 text-faint">{k}</dt>
              <dd className={cx('min-w-0', /^SÍ/.test(v) && 'font-medium text-accent')}>
                <Linked text={v} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      {n.intro.length > 0 && (
        <div className="text-sm leading-relaxed text-muted">
          <Blocks lines={n.intro} />
        </div>
      )}
      {sections.length > 0 && (
        <div>
          <div className="flex items-center justify-end">
            {sections.length > 1 && (
              <button type="button" className="text-[11px] text-muted hover:text-fg" onClick={() => setOpen(all ? new Set() : new Set(sections.map((s) => s.title)))}>
                {all ? 'Plegar todo' : 'Desplegar todo'}
              </button>
            )}
          </div>
          {sections.map((s) => (
            <Section
              key={s.title}
              section={s}
              open={open.has(s.title)}
              onToggle={() =>
                setOpen((prev) => {
                  const next = new Set(prev)
                  if (next.has(s.title)) next.delete(s.title)
                  else next.add(s.title)
                  return next
                })
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}
