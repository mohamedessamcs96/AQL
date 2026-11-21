// Dates, money and statuses in the reader's language.
import type { Locale } from '../i18n'
import type { RequestStatus } from './types'

const rtf = (l: Locale) => new Intl.RelativeTimeFormat(l === 'ar' ? 'ar' : 'en', { numeric: 'auto' })

/** "3 hours ago", "yesterday", "12 Oct". */
export function ago(iso: string, l: Locale, now = Date.now()) {
  const s = Math.round((new Date(iso).getTime() - now) / 1000)
  const a = Math.abs(s)
  if (a < 60) return l === 'ar' ? 'الآن' : 'just now'
  if (a < 3600) return rtf(l).format(Math.round(s / 60), 'minute')
  if (a < 86400) return rtf(l).format(Math.round(s / 3600), 'hour')
  if (a < 7 * 86400) return rtf(l).format(Math.round(s / 86400), 'day')
  return new Date(iso).toLocaleDateString(l === 'ar' ? 'ar' : 'en-GB', { day: 'numeric', month: 'short' })
}

/** A due date ("2026-11-30") as "tomorrow", "in 9 days", "Fri 30 Nov" or "overdue". */
export function due(value: string, l: Locale) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value || (l === 'ar' ? 'مرن' : 'Flexible')
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  const d = new Date(`${value}T12:00:00`)
  const days = Math.round((d.getTime() - today.getTime()) / 86400000)
  if (days < 0) return l === 'ar' ? 'فات موعده' : 'overdue'
  if (days <= 14) return rtf(l).format(days, 'day')
  return d.toLocaleDateString(l === 'ar' ? 'ar' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

export const euro = (n: number) => `€${n.toLocaleString('en')}`

const statusText: Record<RequestStatus, [string, string]> = {
  open: ['Open', 'مفتوح'],
  in_progress: ['In progress', 'قيد التنفيذ'],
  delivered: ['Delivered, waiting for approval', 'سُلّم، بانتظار الموافقة'],
  disputed: ['Being looked at by our team', 'قيد المراجعة من فريقنا'],
  completed: ['Completed', 'مكتمل'],
  cancelled: ['Cancelled', 'أُلغي'],
}
export const statusLabel = (s: RequestStatus, l: Locale) => statusText[s][l === 'ar' ? 1 : 0]

export const stages = ['Matched', 'Thinking', 'Polishing', 'Delivered'] as const

/** Tree rings grow with finished jobs: one ring for every five. */
export const ringsFor = (jobs: number) => Math.max(1, Math.floor(jobs / 5))

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')
