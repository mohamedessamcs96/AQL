'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { call, explain } from '../lib/client'
import type { Account } from '../lib/types'
import { useTr } from './LocaleProvider'

const field = 'h-12 w-full rounded-md border border-line bg-paper px-4 outline-none focus:border-forest'

export function AccountSettings({ me }: { me: Account }) {
  const tr = useTr()
  const router = useRouter()
  const [asker, setAsker] = useState(me.role !== 'brain')
  const [brain, setBrain] = useState(me.role !== 'client')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  return (
    <form
      className="prose-col space-y-5"
      onSubmit={async (e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        setBusy(true)
        setError('')
        setSaved(false)
        try {
          const rate = String(f.get('rate') ?? '').trim()
          await call('/auth/me', {
            method: 'PATCH',
            body: {
              name: f.get('name'),
              headline: f.get('headline'),
              location: f.get('location'),
              bio: f.get('bio'),
              skills: String(f.get('skills') ?? '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 12),
              rate: rate ? Number(rate) : null,
              role: asker && brain ? 'both' : brain ? 'brain' : 'client',
              prefs: { offers: f.get('offers') === 'on', messages: f.get('messages') === 'on', practice: f.get('practice') === 'on' },
            },
          })
          setSaved(true)
          router.refresh()
        } catch (err) {
          setError(explain(err))
        } finally {
          setBusy(false)
        }
      }}
    >
      <label className="block"><span className="mb-1 block text-sm font-semibold">{tr('Name')}</span><input name="name" required minLength={2} maxLength={80} className={field} defaultValue={me.name} /></label>
      <label className="block"><span className="mb-1 block text-sm font-semibold">{tr('Headline')}</span><input name="headline" maxLength={120} className={field} defaultValue={me.headline} /></label>
      <label className="block"><span className="mb-1 block text-sm font-semibold">{tr('City')}</span><input name="location" maxLength={80} className={field} defaultValue={me.location} /></label>
      <label className="block"><span className="mb-1 block text-sm font-semibold">{tr('About you')}</span><textarea name="bio" rows={3} maxLength={1000} className="w-full rounded-md border border-line bg-paper p-4 outline-none focus:border-forest" defaultValue={me.bio} /></label>
      <fieldset className="space-y-2"><legend className="text-sm font-semibold">{tr('I am')}</legend>
        <label className="flex items-center gap-3"><input type="checkbox" checked={asker} onChange={(e) => (e.target.checked || brain) && setAsker(e.target.checked)} className="size-4 accent-[var(--color-forest)]" />{tr('Asker')}</label>
        <label className="flex items-center gap-3"><input type="checkbox" checked={brain} onChange={(e) => (e.target.checked || asker) && setBrain(e.target.checked)} className="size-4 accent-[var(--color-forest)]" />{tr('Brain')}</label>
      </fieldset>
      {brain && (
        <>
          <label className="block"><span className="mb-1 block text-sm font-semibold">{tr('Skills, separated by commas')}</span><input name="skills" maxLength={500} className={field} defaultValue={me.skills.join(', ')} /></label>
          <label className="block"><span className="mb-1 block text-sm font-semibold">{tr('Rate per hour (€)')}</span><input name="rate" type="number" min={1} max={10000} className={field} defaultValue={me.rate ?? ''} /></label>
        </>
      )}
      <fieldset className="space-y-2"><legend className="text-sm font-semibold">{tr('Email me about')}</legend>
        {([['offers', 'New offers'], ['messages', 'Messages'], ['practice', 'Daily practice reminder']] as const).map(([k, label]) => (
          <label key={k} className="flex items-center gap-3"><input name={k} type="checkbox" defaultChecked={me.prefs[k] !== false} className="size-4 accent-[var(--color-forest)]" />{tr(label)}</label>
        ))}
      </fieldset>
      {error && <p role="alert" className="text-sm text-btn-dark">{tr(error)}</p>}
      <div className="flex items-center gap-4">
        <button disabled={busy} className="h-12 rounded-xl bg-btn px-7 text-sm font-semibold text-paper hover:bg-btn-dark disabled:opacity-60">{tr('Save')}</button>
        {saved && <span role="status" className="text-sm text-forest">{tr('Saved')}</span>}
      </div>
    </form>
  )
}
