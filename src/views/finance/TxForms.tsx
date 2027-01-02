import { useState, type FormEvent } from 'react'
import { Plus, Settings2, Trash2 } from 'lucide-react'
import { Button, Card, Field, Modal, Segmented } from '../../components/ui'
import { positiveAmount } from '../../lib/amount'
import { matchRule } from '../../lib/budget'
import { UNCATEGORIZED, categoryLabel, categoryNames, normaliseCategory } from '../../lib/categories'
import { fmtMoney } from '../../lib/format'
import { TX_STYLES } from '../../lib/theme'
import { TX_TYPES, type Transaction, type TxType } from '../../lib/types'
import { useChanged, useSubmit } from '../../lib/useSubmit'
import { useData } from '../../state/data'
import { useToast } from '../../state/toast'

export interface TxDraft {
  type: TxType
  amount: string
  date: string
  category: string
  concept: string
  account: string
}

/**
 * Category a new movement starts with. None is guessed: it goes to «Por revisar» unless you pick one or a rule
 * recognises the concept (a type with a single category leaves nothing to choose).
 */
const startCategory = (names: string[]) => (names.length === 1 ? names[0] : UNCATEGORIZED)

export function usePrimaryAccountName(): string {
  const { data } = useData()
  return data.accounts.find((a) => a.is_primary)?.name ?? data.accounts[0]?.name ?? 'Cuenta principal'
}

const MANAGE = '__manage__'

export function TxFields({ value, onChange, onManage }: { value: TxDraft; onChange: (patch: Partial<TxDraft>) => void; onManage: (tab: 'accounts' | 'categories') => void }) {
  const { data } = useData()
  const names = categoryNames(data, value.type)
  const options = [...new Set([UNCATEGORIZED, value.category || UNCATEGORIZED, ...names])]
  const accounts = data.accounts.map((a) => a.name)
  const accountOptions = accounts.includes(value.account) || !value.account ? accounts : [value.account, ...accounts]

  return (
    <div className="space-y-3">
      <Segmented
        className="w-full [&>button]:flex-1 [&>button]:justify-center"
        value={value.type}
        onChange={(type) => onChange({ type, category: startCategory(categoryNames(data, type)) })}
        options={TX_TYPES.map((t) => ({ value: t, label: TX_STYLES[t].label }))}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Importe (€)">
          <input className="field num" inputMode="decimal" placeholder="0,00" value={value.amount} onChange={(e) => onChange({ amount: e.target.value })} required />
        </Field>
        <Field label="Fecha">
          <input type="date" className="field num" value={value.date} onChange={(e) => onChange({ date: e.target.value })} required />
        </Field>
        <Field label="Categoría">
          <select
            className="field"
            value={value.category}
            onChange={(e) => (e.target.value === MANAGE ? onManage('categories') : onChange({ category: e.target.value }))}
          >
            {options.map((c) => (
              <option key={c} value={c}>
                {c === UNCATEGORIZED ? '⚠ Sin categorizar (por revisar)' : categoryLabel(c)}
              </option>
            ))}
            <option value={MANAGE}>＋ Gestionar categorías…</option>
          </select>
        </Field>
        <Field label={value.type === 'investment' ? 'Ahorrar en' : 'Cuenta'}>
          {accountOptions.length ? (
            <select className="field" value={value.account} onChange={(e) => (e.target.value === MANAGE ? onManage('accounts') : onChange({ account: e.target.value }))}>
              {accountOptions.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
              <option value={MANAGE}>＋ Gestionar cuentas…</option>
            </select>
          ) : (
            <input className="field" placeholder="Nombre de la cuenta" value={value.account} onChange={(e) => onChange({ account: e.target.value })} />
          )}
        </Field>
      </div>
      <Field label="Concepto">
        <input className="field" placeholder="Descripción" value={value.concept} onChange={(e) => onChange({ concept: e.target.value })} maxLength={200} />
      </Field>
    </div>
  )
}

const toRow = (v: TxDraft, amount: number) => ({
  type: v.type,
  amount,
  date: v.date,
  category: normaliseCategory(v.category) || UNCATEGORIZED,
  concept: v.concept.trim(),
  account: v.account.trim() || 'Cuenta principal',
})

export function QuickEntry({ defaultDate, onManage, bare, onDone }: { defaultDate: string; onManage: (tab: 'accounts' | 'categories') => void; bare?: boolean; onDone?: () => void }) {
  const { data, create, savedMessage } = useData()
  const toast = useToast()
  const { busy, run, open: stillOpen } = useSubmit()
  const primary = usePrimaryAccountName()
  const blank = (type: TxType = 'expense'): TxDraft => ({
    type,
    amount: '',
    date: defaultDate,
    category: startCategory(categoryNames(data, type)),
    concept: '',
    account: type === 'investment' ? (data.accounts.find((a) => a.kind === 'savings')?.name ?? primary) : primary,
  })
  const [v, setV] = useState(blank)
  const [lastDefault, setLastDefault] = useState(defaultDate)
  if (lastDefault !== defaultDate) {
    setLastDefault(defaultDate)
    setV((x) => ({ ...x, date: defaultDate }))
  }
  // Follow the primary account (or new accounts/categories) until the user picks one by hand.
  const [accountTouched, setAccountTouched] = useState(false)
  const [categoryTouched, setCategoryTouched] = useState(false)
  const autoAccount = blank(v.type).account
  if (!accountTouched && v.account !== autoAccount) setV((x) => ({ ...x, account: autoAccount }))

  async function save() {
    const amount = positiveAmount(v.amount)
    if (amount === null || !v.date) return
    const saved = await create('transactions', toRow(v, amount))
    if (!saved) return
    toast('success', savedMessage(saved.id, `${TX_STYLES[v.type].label}: ${fmtMoney(amount)}${saved.category === UNCATEGORIZED ? ' · en «Por revisar»' : ''}`))
    if (!stillOpen()) return
    setV(blank(v.type))
    setCategoryTouched(false)
    onDone?.()
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    void run(save)
  }

  const form = (
      <form onSubmit={submit} className="space-y-4">
        <TxFields
          value={v}
          onManage={onManage}
          onChange={(p) =>
            setV((x) => {
              if (p.account !== undefined) setAccountTouched(true)
              if (p.type && p.type !== x.type) setAccountTouched(false)
              if (p.category !== undefined) setCategoryTouched(p.type === undefined)
              const next = { ...x, ...p }
              // A rule picks the category while you type, unless you already chose one.
              if (p.type !== undefined || (p.concept !== undefined && !categoryTouched)) next.category = matchRule(data.category_rules, next.concept, next.type)?.category ?? startCategory(categoryNames(data, next.type))
              // Switching to "Saved" pre-selects a savings account; switching back restores the primary.
              if (p.type && p.type !== x.type) next.account = blank(p.type).account
              return next
            })
          }
        />
        <Button type="submit" variant="primary" className="w-full" disabled={busy || positiveAmount(v.amount) === null}>
          <Plus className="size-4" /> Añadir {TX_STYLES[v.type].label.toLowerCase()}
        </Button>
        {v.type === 'investment' && <p className="text-center font-mono text-[10px] text-faint">Mueve dinero de tu cuenta principal a «{v.account}».</p>}
      </form>
  )
  if (bare) return form
  return (
    <Card
      title="Registro rápido"
      action={
        <Button size="sm" variant="ghost" onClick={() => onManage('accounts')}>
          <Settings2 className="size-3.5" /> Gestionar
        </Button>
      }
    >
      {form}
    </Card>
  )
}

export function TxModal({ tx, onClose, onManage }: { tx: Transaction; onClose: () => void; onManage: (tab: 'accounts' | 'categories') => void }) {
  const { data, create, update, remove, savedMessage } = useData()
  const toast = useToast()
  const { busy, run, open: stillOpen } = useSubmit()
  const [always, setAlways] = useState(false)
  const [v, setV] = useState<TxDraft>({ type: tx.type, amount: String(tx.amount).replace('.', ','), date: tx.date, category: tx.category, concept: tx.concept, account: tx.account })
  const amount = positiveAmount(v.amount)
  const dirty = useChanged(v, always)

  async function save() {
    if (amount === null) return
    // The rule first: if the movement then fails, trying again finds the rule made and does not repeat it.
    if (always && canRule && !(await create('category_rules', { pattern: pattern.slice(0, 120), type: v.type, category: normaliseCategory(v.category) }))) return
    if (!(await update('transactions', tx.id, toRow(v, amount)))) return
    toast('success', savedMessage(tx.id, 'Movimiento guardado'))
    if (stillOpen()) onClose()
  }
  const pattern = v.concept.trim().split(/[,*]/)[0].trim()
  const canRule = pattern.length >= 2 && v.category !== tx.category && v.category !== UNCATEGORIZED && matchRule(data.category_rules, v.concept, v.type)?.category !== normaliseCategory(v.category)

  return (
    <Modal
      open
      onClose={onClose}
      dirty={dirty}
      title="Editar movimiento"
      footer={
        <>
          <Button
            variant="danger"
            className="mr-auto"
            onClick={async () => {
              onClose()
              await remove('transactions', tx.id)
            }}
          >
            <Trash2 className="size-4" /> Eliminar
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={() => void run(save)} disabled={amount === null || busy}>
            {busy ? 'Guardando…' : 'Guardar'}
          </Button>
        </>
      }
    >
      <TxFields value={v} onChange={(p) => setV((x) => ({ ...x, ...p }))} onManage={onManage} />
      {canRule && (
        <label className="mt-3 flex min-h-9 items-center gap-2 text-sm pointer-coarse:min-h-11">
          <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={always} onChange={(e) => setAlways(e.target.checked)} /> Hacerlo siempre con «{pattern.slice(0, 40)}»
        </label>
      )}
    </Modal>
  )
}
