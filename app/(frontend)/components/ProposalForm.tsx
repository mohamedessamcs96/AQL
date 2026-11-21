'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { call, explain } from '../lib/client'
import { useTr } from './LocaleProvider'
import { Card } from './ui'

const field = 'w-full rounded-2xl border border-line bg-paper px-4 py-3 outline-none focus:border-leaf'

export function ProposalForm({ requestId, budget }: { requestId: string; budget: number }) {
  const tr = useTr()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      await call(`/requests/${requestId}/proposals`, {
        body: { coverNote: f.get('note'), price: Number(f.get('price')), days: Number(f.get('days')) },
      })
      router.refresh()
    } catch (err) {
      setError(explain(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <Card className="space-y-4">
        <h2 className="font-display text-2xl text-forest">{tr('Send your offer')}</h2>
        <label className="block">
          <span className="mb-1 block text-sm font-bold">{tr('How would you do it?')}</span>
          <textarea name="note" required minLength={20} maxLength={2000} rows={4} className={field} placeholder={tr('Tell them in your own words how you would think about this, and how you will show it was made by hand.')} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-sm font-bold">{tr('Your price (€)')}</span>
            <input name="price" required type="number" min={5} defaultValue={budget} className={field} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-bold">{tr('Days')}</span>
            <input name="days" required type="number" min={1} max={365} defaultValue={3} className={field} />
          </label>
        </div>
        {error && <p role="alert" className="text-sm text-btn-dark">{tr(error)}</p>}
        <button disabled={busy} className="h-11 rounded-xl bg-btn px-6 text-sm font-bold text-white transition hover:bg-btn-dark disabled:opacity-60">{busy ? tr('Sending…') : tr('Send offer')}</button>
      </Card>
    </form>
  )
}
