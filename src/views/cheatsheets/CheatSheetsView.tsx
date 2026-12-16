import { useState } from 'react'
import { Check, Copy, ExternalLink, Search } from 'lucide-react'
import { PageHeader } from '../../components/Shell'
import { Button, Card, Empty, Segmented } from '../../components/ui'
import { CHEATSHEETS, CHEAT_LEVELS, type CheatLevel, type Snippet } from '../../data/cheatsheets'

const LEVEL_LABELS: Record<CheatLevel, string> = { basico: 'Básico', intermedio: 'Intermedio', avanzado: 'Avanzado' }
const KEY = 'ph-cheatsheet'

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

export function CheatSheetsView() {
  const [language, setLanguage] = useState(readLanguage)
  const [level, setLevel] = useState<CheatLevel>('basico')
  const [query, setQuery] = useState('')
  const sheet = CHEATSHEETS.find((s) => s.id === language) ?? CHEATSHEETS[0]

  function pick(id: string) {
    setLanguage(id)
    try {
      localStorage.setItem(KEY, id)
    } catch {
      /* ignore */
    }
  }

  // A search looks through the three levels of the chosen language.
  const q = fold(query.trim())
  const levels: readonly CheatLevel[] = q ? CHEAT_LEVELS : [level]
  const shown = levels.flatMap((l) =>
    sheet.levels[l]
      .filter((s) => !q || fold(`${s.title}\n${s.code}\n${s.note ?? ''}`).includes(q))
      .map((snippet) => ({ snippet, level: l })),
  )

  return (
    <>
      <PageHeader
        eyebrow={`${sheet.name} ${sheet.version}`}
        title="Cheat Sheets"
        keep
        actions={
          <a href={sheet.docs} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1.5 text-sm text-muted hover:text-fg">
            Documentación <ExternalLink className="size-3.5" />
          </a>
        }
      />
      <div className="mb-4 flex flex-col items-start gap-2">
        <Segmented value={language} onChange={pick} options={CHEATSHEETS.map((s) => ({ value: s.id, label: s.name }))} />
        <Segmented
          value={level}
          onChange={(l) => {
            setLevel(l)
            setQuery('')
          }}
          options={CHEAT_LEVELS.map((l) => ({ value: l, label: LEVEL_LABELS[l] }))}
        />
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
          <input
            type="search"
            className="field !pl-9"
            placeholder={`Buscar en ${sheet.name} (todos los niveles)`}
            aria-label="Buscar ejemplos"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {shown.length === 0 ? (
        <Empty>Ningún ejemplo coincide con «{query}».</Empty>
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {shown.map(({ snippet, level: l }) => (
            <SnippetCard key={`${sheet.id}-${snippet.title}`} snippet={snippet} badge={q ? LEVEL_LABELS[l] : undefined} />
          ))}
        </div>
      )}
    </>
  )
}

function SnippetCard({ snippet, badge }: { snippet: Snippet; badge?: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard not available: the code can still be selected by hand */
    }
  }

  return (
    <Card
      title={
        <>
          {snippet.title}
          {badge && <span className="ml-2 text-xs font-normal text-faint">{badge}</span>}
        </>
      }
      action={
        <Button variant="ghost" size="icon" onClick={() => void copy()} aria-label={copied ? 'Copiado' : `Copiar: ${snippet.title}`} title="Copiar">
          {copied ? <Check className="size-4 text-emerald-500" /> : <Copy className="size-4" />}
        </Button>
      }
    >
      <pre className="scrollbar-thin overflow-x-auto rounded-lg bg-surface-2 p-3 font-mono text-xs leading-relaxed">
        <code>{snippet.code}</code>
      </pre>
      {snippet.note && <p className="mt-2 text-xs text-muted">{snippet.note}</p>}
    </Card>
  )
}
