'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { call, explain } from '../lib/client'
import { useTr } from './LocaleProvider'
import { Card } from './ui'

// For the helper: hand in the finished work.
export function DeliverForm({ requestId }: { requestId: string }) {
  const tr = useTr()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        const delivery = new FormData(e.currentTarget).get('delivery')
        setBusy(true)
        setError('')
        try {
          await call(`/requests/${requestId}/deliver`, { body: { delivery } })
          router.refresh()
        } catch (err) {
          setError(explain(err))
          setBusy(false)
        }
      }}
    >
      <Card className="space-y-4">
        <h3 className="font-display text-2xl text-forest">{tr('Deliver the work')}</h3>
        <textarea name="delivery" required minLength={10} maxLength={20000} rows={6} className="w-full rounded-2xl border border-line bg-paper p-4 outline-none focus:border-leaf" placeholder={tr('Paste the finished work, or describe what you are sending and how you made it (notes, drafts, voice note).')} />
        {error && <p role="alert" className="text-sm text-btn-dark">{tr(error)}</p>}
        <button disabled={busy} className="h-11 rounded-xl bg-btn px-6 text-sm font-bold text-white transition hover:bg-btn-dark disabled:opacity-60">{tr('Deliver')}</button>
      </Card>
    </form>
  )
}
