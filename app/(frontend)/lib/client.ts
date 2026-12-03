// Calling the Human Intelligence API from the browser, through the /backend rewrite.
// The login cookie is sent automatically because it is the same address.

export class ClientError extends Error {
  status: number
  fields: { field: string; message: string }[]
  constructor(status: number, message: string, fields: { field: string; message: string }[] = []) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

export async function call<T = unknown>(path: string, init: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/backend/api${path}`, {
      method: init.method ?? (init.body || init.form ? 'POST' : 'GET'),
      credentials: 'same-origin',
      headers: init.body ? { 'content-type': 'application/json' } : undefined,
      body: init.form ?? (init.body ? JSON.stringify(init.body) : undefined),
    })
  } catch {
    throw new ClientError(0, 'Can’t reach Human Intelligence. Check your connection and try again.')
  }
  const text = await res.text()
  const json = text ? JSON.parse(text) : null
  if (!res.ok) throw new ClientError(res.status, json?.error ?? 'Something went wrong', json?.fields ?? [])
  return json as T
}

/** A readable message for an error, including the first field problem. */
export function explain(e: unknown): string {
  if (e instanceof ClientError) return e.fields[0] ? `${e.message}: ${e.fields[0].message}` : e.message
  return 'Something went wrong. Please try again.'
}

/** The person's own date, so "today" matches their time zone. */
export function localDay(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
