'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { call, explain } from '../lib/client'
import { useTr } from './LocaleProvider'

// For members: add what you did towards this week's challenge.
export function CircleProgress({ circleId, unit }: { circleId: string; unit: string }) {
  const tr = useTr()
  const router = useRouter()
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <form
      className="mt-4"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setError('')
        try {
          await call(`/circles/${circleId}/progress`, { body: { amount: Number(amount) } })
          setAmount('')
          router.refresh()
        } catch (err) {
          setError(explain(err))
        } finally {
          setBusy(false)
        }
      }}
    >
      <label className="text-sm font-semibold">{tr('Add yours')}</label>
      <div className="mt-1 flex gap-2">
        <input type="number" min={1} max={1000} required value={amount} onChange={(e) => setAmount(e.target.value)} className="h-11 w-24 rounded-md border border-line bg-paper px-3 outline-none focus:border-forest" aria-label={tr(unit)} />
        <span className="self-center text-sm text-muted">{tr(unit)}</span>
        <button disabled={busy} className="ms-auto h-11 rounded-xl bg-btn px-5 text-sm font-semibold text-paper hover:bg-btn-dark disabled:opacity-50">{tr('Add')}</button>
      </div>
      {error && <p role="alert" className="mt-1 text-sm text-btn-dark">{tr(error)}</p>}
    </form>
  )
}
