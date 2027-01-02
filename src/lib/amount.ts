/** The one reader of amounts typed or pasted as text (forms, bank files). Pure. */

/** To the cent, without the «-0» that adding decimals can leave (0.3 - 0.1 - 0.2). */
export const roundCents = (n: number) => Math.round(n * 100) / 100 || 0

/**
 * «1.234,56», «1,234.56», «12,50», «12.5», «-3,20 €», «3,20-» → number, to the cent; anything else → null.
 *
 * With both separators the last one is the decimal. With only one there is a doubt: «1.234» could be 1234 or
 * 1.23. Amounts have cents, never thousandths, and here the thousands separator is the dot, so one to three
 * digits followed by groups of exactly three are thousands: «1.234» = 1234, and so is «1,234». Any other number
 * of digits after it is the decimal part («1.2», «1234.567», «0.123»).
 * Only for text: a numeric cell of a spreadsheet already says what it is worth.
 */
export function readAmount(raw: string): number | null {
  let s = raw.replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/[\u2212\u2013]/g, '-').replace(/€|\$|£|(?:euros?|eur|usd)\b/gi, '').trim()
  const sign = s.match(/^([+-])\s*|\s*([+-])$/)
  if (sign) s = s.replace(sign[0], '').trim()
  // Spaces only between groups of three.
  if (/\s/.test(s)) {
    if (!/^\d{1,3}(?:\s\d{3})+(?:[.,]\d*)?$/.test(s)) return null
    const [whole, cents = ''] = s.replace(/\s/g, '').split(/[.,]/)
    s = `${whole},${cents}0`
  }
  const m = s.match(/^(\d{1,3}(?:\.\d{3})+),(\d*)$/) ?? s.match(/^(\d{1,3}(?:,\d{3})+)\.(\d*)$/) ?? s.match(/^([1-9]\d{0,2}(?:\.\d{3})+|[1-9]\d{0,2}(?:,\d{3})+)()$/) ?? s.match(/^(\d*)[.,]?(\d*)$/)
  if (!m || !/\d/.test(s)) return null
  const n = Number(`${m[1].replace(/[.,]/g, '') || 0}.${m[2] || 0}`)
  return Number.isFinite(n) ? roundCents(sign && (sign[1] ?? sign[2]) === '-' ? -n : n) : null
}

/** For forms, where the sign is another field: the amount without it, or null if it is not a usable amount. */
export function positiveAmount(raw: string): number | null {
  const n = Math.abs(readAmount(raw) ?? 0)
  return n > 0 && n < 100_000_000 ? n : null
}
