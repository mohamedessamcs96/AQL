'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { call, explain } from '../lib/client'
import { Icon } from './Icon'
import { useTr } from './LocaleProvider'

export function MessageForm({ requestId, to }: { requestId: string; to?: string }) {
  const tr = useTr()
  const router = useRouter()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <form
      className="mt-6"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!text.trim()) return
        setBusy(true)
        setError('')
        try {
          await call(`/requests/${requestId}/messages`, { body: { text, ...(to ? { with: to } : {}) } })
          setText('')
          router.refresh()
        } catch (err) {
          setError(explain(err))
        } finally {
          setBusy(false)
        }
      }}
    >
      <div className="flex gap-3">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} aria-label={tr('Message')} placeholder={tr('Write a message')} className="h-12 flex-1 rounded-md border border-line bg-paper px-4 outline-none focus:border-forest" />
        <button disabled={busy || !text.trim()} className="grid size-12 place-items-center rounded-xl bg-btn text-paper transition hover:bg-btn-dark disabled:opacity-50" aria-label={tr('Send')}><Icon name="send" className="size-5" /></button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-btn-dark">{tr(error)}</p>}
    </form>
  )
}
