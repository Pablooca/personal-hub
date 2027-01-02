/**
 * What a failed write means. The question is never "is there a connection?" but
 * "would sending the same thing again later work?":
 *   transient  → yes, or nobody knows: keep it and try again.
 *   permission → only if the session was missing; whoever sends it checks.
 *   refused    → no: the server understood it and said no.
 */
export type Failure = 'transient' | 'permission' | 'refused'

type ServerError = { code?: unknown; status?: unknown; statusCode?: unknown; message?: unknown }

export const errorMessage = (e: unknown) => (e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : String(e))
export const errorCode = (e: unknown) => String((e as ServerError | null)?.code ?? '')
const errorStatus = (e: unknown) => Number((e as ServerError | null)?.status ?? (e as ServerError | null)?.statusCode ?? 0) || 0

export function isNetworkError(e: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  return /failed to fetch|load failed|networkerror|network request failed|fetch failed|timed? ?out|ERR_INTERNET/i.test(errorMessage(e))
}

/** Thrown instead of sending a write (or a read) with the public key: nobody is signed in right now. */
export const noSession = () => Object.assign(new Error('La sesión ha caducado'), { code: 'NO_SESSION', status: 401 })

export function classifyError(e: unknown): Failure {
  if (isNetworkError(e)) return 'transient'
  const code = errorCode(e)
  const status = errorStatus(e)
  if (code === 'NO_SESSION' || /^PGRST30[0-3]$/.test(code) || /\bjwt\b/i.test(errorMessage(e))) return 'transient'
  // PostgREST answers 401 to "permission denied" when the request carried no user at all.
  if (code === '42501') return status === 401 ? 'transient' : 'permission'
  if (status === 401 || status === 408 || status === 425 || status === 429 || status >= 500) return 'transient'
  // Postgres: bad data, broken constraint, unknown column or table, raised by a trigger.
  if (/^(22|23|42)[0-9A-Z]{3}$/.test(code) || code === 'P0001') return 'refused'
  // PostgREST: column or table not in the schema, row to update no longer there, malformed request.
  if (/^PGRST[12]\d\d$/.test(code)) return 'refused'
  if (code && status >= 400) return status === 403 ? 'permission' : 'refused'
  // Without a code it may come from something in between: only what can't depend on the moment is final.
  if ([400, 405, 409, 410, 413, 414, 415, 422].includes(status)) return 'refused'
  return 'transient'
}

/** Already applied on a previous attempt whose answer got lost. */
export const isDuplicate = (e: unknown) => errorCode(e) === '23505' && /_pkey/.test(errorMessage(e))

/** Why the server said no, for someone who doesn't know Postgres. */
export function explainRefusal(code: string, message: string): string {
  if (code === 'PGRST204' || code === '42703') return 'A la base de datos le falta una columna. Vuelve a ejecutar supabase/schema.sql y pulsa Reintentar.'
  if (code === 'PGRST205' || code === '42P01') return 'A la base de datos le falta una tabla. Vuelve a ejecutar supabase/schema.sql y pulsa Reintentar.'
  if (code === 'PGRST116') return 'El registro ya no existe: se borró aquí o en otro dispositivo.'
  if (code === '23505') return 'Ya existe otro registro igual y no se admiten repetidos.'
  if (code === '23503') return 'Depende de otro registro que no está en el servidor (se borró o también se rechazó).'
  if (code === '23502') return 'Falta un dato obligatorio.'
  if (code === '23514') return 'Algún valor está fuera de lo permitido.'
  if (code.startsWith('22')) return 'Algún valor es demasiado largo o no tiene el formato esperado.'
  if (code === '42501') return 'Tu usuario no tiene permiso para este cambio.'
  return `El servidor no lo admite: ${message}`
}
