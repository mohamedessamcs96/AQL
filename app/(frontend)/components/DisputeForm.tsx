'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { call, explain } from '../lib/client'
import { useTr } from './LocaleProvider'
import { Card } from './ui'

const field = 'w-full rounded-2xl border border-line bg-paper px-4 py-3 outline-none focus:border-leaf'

const reasons = [
  ['not-human', 'It doesn’t look human-made'],
  ['not-what-i-asked', 'It isn’t what I asked for'],
  ['late', 'It arrived late'],
  ['other', 'Something else'],
] as const

export function DisputeForm({ requestId }: { requestId: string }) {
  const tr = useTr()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        setBusy(true)
        setError('')
        try {
          await call(`/requests/${requestId}/dispute`, { body: { reason: f.get('reason'), text: f.get('text') } })
          router.push(`/account/work/${requestId}`)
          router.refresh()
        } catch (err) {
          setError(explain(err))
          setBusy(false)
        }
      }}
    >
      <Card className="space-y-4">
        <select name="reason" required className={field} aria-label={tr('Reason')} defaultValue="">
          <option value="" disabled>{tr('What went wrong?')}</option>
          {reasons.map(([v, label]) => <option key={v} value={v}>{tr(label)}</option>)}
        </select>
        <textarea name="text" required minLength={20} maxLength={4000} rows={5} className={field} placeholder={tr('Tell us what happened, in your own words.')} aria-label={tr('Statement')} />
        <p className="text-sm text-muted">{tr('Your payment stays held while a person on our team reads both sides. They reply within two working days.')}</p>
        {error && <p role="alert" className="text-sm text-btn-dark">{tr(error)}</p>}
        <button disabled={busy} className="h-11 rounded-xl bg-btn px-6 text-sm font-bold text-white transition hover:bg-btn-dark disabled:opacity-60">{tr('Open a dispute')}</button>
      </Card>
    </form>
  )
}
