'use client'

import { useLocale, useTr } from './LocaleProvider'
import Link from 'next/link'
import { useState } from 'react'
import { call, explain } from '../lib/client'
import { Sprout } from './Art'
import { Icon } from './Icon'
import { Card } from './ui'

export function ReviewForm({ requestId, brain, amount }: { requestId: string; brain: string; amount: number }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const tr = useTr()
  const ar = useLocale() === 'ar'
  const [stars, setStars] = useState(5)
  const [human, setHuman] = useState(true)
  const [done, setDone] = useState(false)

  if (done)
    return (
      <Card className="flex flex-col items-center py-12 text-center">
        <Sprout className="size-20" />
        <h2 className="font-display text-4xl text-forest">{tr('Thank you')}</h2>
        <p className="mt-2 text-muted">{ar ? `تم تحويل €${amount} إلى ${brain}. شجرتهم نمت قليلًا للتو.` : `€${amount} was released to ${brain}. Their Tree just grew a little.`}</p>
        <Link href="/account" className="mt-6 inline-flex h-11 items-center rounded-xl bg-btn px-6 text-sm font-bold text-white">{tr('Back to your work')}</Link>
      </Card>
    )

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setError('')
        try {
          await call(`/requests/${requestId}/complete`, { body: { stars, text, feltHuman: human } })
          // Stay on the thank-you card; the rest of the site reloads its data on the next visit.
          setDone(true)
        } catch (err) {
          setError(explain(err))
          setBusy(false)
        }
      }}
    >
      <Card className="space-y-5">
        <fieldset>
          <legend className="font-display text-2xl text-forest">{tr('How was it?')}</legend>
          <div className="mt-2 flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} onClick={() => setStars(n)} aria-label={ar ? `${n} نجوم` : `${n} star${n > 1 ? 's' : ''}`} aria-pressed={stars === n} className={n <= stars ? 'text-bark' : 'text-line'}>
                <Icon name="star" filled className="size-9" />
              </button>
            ))}
          </div>
        </fieldset>
        <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} aria-label={tr('Your review')} className="w-full rounded-2xl border border-line bg-paper p-4 outline-none focus:border-leaf" placeholder={ar ? `بضع كلمات لـ ${brain}` : `A few words for ${brain}`} />
        <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line p-4">
          <input type="checkbox" checked={human} onChange={(e) => setHuman(e.target.checked)} className="size-5 accent-[var(--color-leaf)]" />
          <span className="font-semibold">{tr('This felt human ✓')}</span>
        </label>
        {error && <p role="alert" className="text-sm text-btn-dark">{tr(error)}</p>}
        <button disabled={busy} className="h-12 w-full rounded-xl bg-btn disabled:opacity-60 text-sm font-bold text-white transition hover:bg-btn-dark">{ar ? `حوّل €${amount} إلى ${brain}` : `Release €${amount} to ${brain}`}</button>
      </Card>
    </form>
  )
}
