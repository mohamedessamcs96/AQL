'use client'

// Small buttons that change something through the API, then refresh the page.
import { useRouter } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { call, explain } from '../lib/client'
import { stages } from '../lib/format'
import { useTr } from './LocaleProvider'

const primary = 'h-11 rounded-xl bg-btn px-6 text-sm font-semibold text-paper transition hover:bg-btn-dark disabled:opacity-50'
const quiet = 'h-11 rounded-xl border border-line bg-paper px-5 text-sm font-semibold text-ink transition hover:border-forest disabled:opacity-50'
const link = 'text-sm font-semibold text-forest underline underline-offset-4 decoration-moss disabled:opacity-50'

function ActionButton({ path, body, children, look = 'primary', confirm, after }: { path: string; body?: unknown; children: ReactNode; look?: 'primary' | 'quiet' | 'link'; confirm?: string; after?: string }) {
  const router = useRouter()
  const tr = useTr()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        disabled={busy}
        className={look === 'primary' ? primary : look === 'quiet' ? quiet : link}
        onClick={async () => {
          if (confirm && !window.confirm(tr(confirm))) return
          setBusy(true)
          setError('')
          try {
            await call(path, { body: body ?? {} })
            if (after) router.push(after)
            router.refresh()
          } catch (e) {
            setError(explain(e))
          } finally {
            setBusy(false)
          }
        }}
      >
        {children}
      </button>
      {error && <span role="alert" className="text-sm text-btn-dark">{tr(error)}</span>}
    </span>
  )
}

export function LogoutButton({ className = link }: { className?: string }) {
  const router = useRouter()
  const tr = useTr()
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        await call('/auth/logout', { body: {} }).catch(() => {})
        router.push('/')
        router.refresh()
      }}
    >
      {tr('Log out')}
    </button>
  )
}

export function AcceptOffer({ id, label, requestId }: { id: string; label: string; requestId: string }) {
  return <ActionButton path={`/proposals/${id}/accept`} confirm="Accept this offer? The price is held safely until you approve the work." after={`/account/work/${requestId}`}>{label}</ActionButton>
}

export function WithdrawOffer({ id }: { id: string }) {
  const tr = useTr()
  return <ActionButton path={`/proposals/${id}/withdraw`} look="link" confirm="Withdraw your offer?">{tr('Withdraw my offer')}</ActionButton>
}

export function CancelRequest({ id }: { id: string }) {
  const tr = useTr()
  return <ActionButton path={`/requests/${id}/cancel`} look="link" confirm="Cancel this request? Waiting offers will be declined.">{tr('Cancel this request')}</ActionButton>
}

export function JoinCircle({ id, joined }: { id: string; joined: boolean }) {
  const tr = useTr()
  return joined ? (
    <ActionButton path={`/circles/${id}/leave`} look="quiet">{tr('Leave this circle')}</ActionButton>
  ) : (
    <ActionButton path={`/circles/${id}/join`}>{tr('Join this circle')}</ActionButton>
  )
}

export function MarkAllRead() {
  const tr = useTr()
  return <ActionButton path="/me/notifications/read" look="link">{tr('Mark all as read')}</ActionButton>
}

/** For the helper: move the job to its next stage. */
export function StageControl({ id, stage }: { id: string; stage: number }) {
  const tr = useTr()
  const next = stage + 1
  if (next > 2) return null // the last stage is reached by delivering
  return <ActionButton path={`/requests/${id}/stage`} body={{ stage: next }} look="quiet">{tr('Move to')} {tr(stages[next])}</ActionButton>
}
