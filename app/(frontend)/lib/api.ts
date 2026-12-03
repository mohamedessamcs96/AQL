// Calling the Human Intelligence API from server components.
// The login cookie (bb_token) lives on the website's own address, because the
// browser reaches the API through the /backend rewrite in next.config.mjs.
import { cookies, headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { cache } from 'react'
import type { Account } from './types'

export const API_URL = process.env.API_URL ?? 'http://localhost:4000'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function visitorHeaders(h: Headers): Record<string, string> {
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip')
  if (!ip) return {}
  const secret = process.env.PROXY_SECRET
  return secret ? { 'x-client-ip': ip, 'x-proxy-secret': secret } : { 'x-forwarded-for': ip }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = (await cookies()).get('bb_token')?.value
  const h = await headers()
  const res = await fetch(`${API_URL}/api${path}`, {
    method: init.method ?? 'GET',
    cache: 'no-store',
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(init.body ? { 'content-type': 'application/json' } : {}),
      // So the API's rate limits count each visitor, not this server (see app/backend/[...path]/route.ts).
      ...visitorHeaders(h),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  })
  const text = await res.text()
  const json = text ? JSON.parse(text) : null
  if (!res.ok) throw new ApiError(res.status, json?.error ?? `The API answered ${res.status}`)
  return json as T
}

/** Like api(), but a 404 (or 403) shows the not-found page. */
export async function apiOrNotFound<T>(path: string): Promise<T> {
  try {
    return await api<T>(path)
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound()
    throw e
  }
}

/** The logged-in person, or null. Asked once per page render. */
export const getViewer = cache(async (): Promise<Account | null> => {
  if (!(await cookies()).get('bb_token')) return null
  try {
    return (await api<{ user: Account }>('/auth/me')).user
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null
    throw e
  }
})

/** For pages that need a login: sends visitors to log in, then back here. */
export async function requireViewer(here: string): Promise<Account> {
  const viewer = await getViewer()
  if (!viewer) redirect(`/login?next=${encodeURIComponent(here)}`)
  return viewer
}
