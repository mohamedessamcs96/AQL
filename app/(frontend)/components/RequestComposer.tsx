'use client'

import { useLocale, useTr } from './LocaleProvider'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { call, explain } from '../lib/client'
import { deliveryFormats, requestTypes } from '../data'
import { tFormat, tType } from '../i18n'
import { Card } from './ui'

const steps = ['What', 'How', 'Budget & date', 'Review']
const field = 'w-full rounded-2xl border border-line bg-paper px-4 py-3 outline-none focus:border-leaf'

export function RequestComposer() {
  const tr = useTr()
  const L = useLocale()
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [v, setV] = useState({ title: '', type: requestTypes[0].label as string, brief: '', format: 'Written' as string, budget: '50', due: '' })
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value })
  const ok = [v.title.trim().length >= 5 && v.brief.trim().length >= 20, true, Number(v.budget) >= 5, true][step]
  const today = new Date().toISOString().slice(0, 10)

  const post = async () => {
    setBusy(true)
    setError('')
    try {
      const { request } = await call<{ request: { id: string } }>('/requests', {
        body: { title: v.title, type: v.type, brief: v.brief, format: v.format, budget: Math.round(Number(v.budget)), due: v.due || 'Flexible' },
      })
      router.push(`/requests/${request.id}?posted=1`)
      router.refresh()
    } catch (e) {
      setError(explain(e))
      setBusy(false)
    }
  }

  return (
    <Card>
      <ol className="mb-6 flex gap-2" aria-label={tr('Steps')}>
        {steps.map((s, i) => (
          <li key={s} aria-current={i === step ? 'step' : undefined} className="flex-1">
            <span className={`block h-1.5 rounded-md ${i <= step ? 'bg-forest' : 'bg-mist'}`} />
            <span className={`mt-1 block text-xs font-semibold ${i === step ? 'text-forest' : 'text-muted'}`}>{i + 1}. {tr(s)}</span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="space-y-4">
          <h2 className="font-display text-3xl text-forest">{tr('What do you need a person to think about?')}</h2>
          <input className={field} placeholder={tr('A short title')} value={v.title} onChange={set('title')} aria-label={tr('Title')} maxLength={120} />
          <select className={field} value={v.type} onChange={set('type')} aria-label={tr('Type')}>
            {requestTypes.map((t) => <option key={t.value} value={t.label}>{tType(L, t.label)}</option>)}
          </select>
          <textarea rows={5} className={field} placeholder={tr('Tell the story. What’s the situation, and what would help?')} value={v.brief} onChange={set('brief')} aria-label={tr('Brief')} maxLength={4000} />
          <p className="text-xs text-muted">{tr('A title of 5 characters or more, and a few sentences (20 characters or more).')}</p>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <h2 className="font-display text-3xl text-forest">{tr('How would you like to receive it?')}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {deliveryFormats.map((f) => (
              <label key={f} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 text-sm font-semibold ${v.format === f ? 'border-leaf bg-mist' : 'border-line'}`}>
                <input type="radio" name="format" checked={v.format === f} onChange={() => setV({ ...v, format: f })} className="accent-[var(--color-leaf)]" />
                {tFormat(L, f)}
              </label>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <h2 className="font-display text-3xl text-forest">{tr('Budget and date')}</h2>
          <label className="block">
            <span className="mb-1 block text-sm font-bold">{tr('Budget (€)')}</span>
            <input type="number" min={5} step={1} className={field} value={v.budget} onChange={set('budget')} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-bold">{tr('Needed by')}</span>
            <input type="date" min={today} className={field} value={v.due} onChange={set('due')} />
          </label>
          <p className="text-sm text-muted">{tr('Your money is held safely and only released when you accept the work.')}</p>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-3">
          <h2 className="font-display text-3xl text-forest">{tr('Ready to plant it?')}</h2>
          <dl className="divide-y divide-line rounded-2xl border border-line text-sm">
            {([['Title', v.title], ['Type', tType(L, v.type)], ['Format', tFormat(L, v.format)], ['Budget', `€${v.budget}`], ['Needed by', v.due || tr('Flexible')]] as const).map(([k, val]) => (
              <div key={k} className="flex justify-between gap-4 px-4 py-3"><dt className="text-muted">{tr(k)}</dt><dd className="font-semibold">{val}</dd></div>
            ))}
          </dl>
          <p className="text-sm text-muted">{v.brief}</p>
          {error && <p role="alert" className="rounded-xl border border-btn/40 bg-btn/5 px-4 py-3 text-sm">{tr(error)}</p>}
        </div>
      )}

      <div className="mt-6 flex justify-between">
        <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)} className="h-11 rounded-xl border border-line bg-paper px-5 text-sm font-semibold text-ink transition hover:border-forest disabled:opacity-40">{tr('Back')}</button>
        {step < 3 ? (
          <button type="button" disabled={!ok} onClick={() => setStep(step + 1)} className="h-11 rounded-xl bg-btn px-6 text-sm font-bold text-white transition hover:bg-btn-dark disabled:opacity-40">{tr('Next')}</button>
        ) : (
          <button type="button" disabled={busy} onClick={post} className="h-11 rounded-xl bg-btn px-6 text-sm font-bold text-white transition hover:bg-btn-dark disabled:opacity-60">{busy ? tr('Posting…') : tr('Post request')}</button>
        )}
      </div>
    </Card>
  )
}
