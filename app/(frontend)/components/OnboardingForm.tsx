'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { call, explain } from '../lib/client'
import type { Practice } from '../lib/types'
import { Icon } from './Icon'
import { useTr } from './LocaleProvider'

const interests = ['Books', 'Walking', 'Writing', 'Planning', 'Languages', 'Puzzles', 'Gardening', 'Memory', 'Cooking', 'Tutoring']

export function OnboardingForm({ practices, next }: { practices: Pick<Practice, 'slug' | 'title'>[]; next?: string }) {
  const tr = useTr()
  const router = useRouter()
  const [picked, setPicked] = useState<string[]>(['Books'])
  const [habit, setHabit] = useState(practices[0]?.slug ?? '')
  const [bio, setBio] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toggle = (i: string) => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setError('')
        try {
          await call('/auth/me', { method: 'PATCH', body: { interests: picked, habit: habit || null, ...(bio.trim() ? { bio: bio.trim() } : {}) } })
          router.push(next ?? (habit ? `/practices/${habit}` : '/'))
          router.refresh()
        } catch (err) {
          setError(explain(err))
          setBusy(false)
        }
      }}
      className="space-y-8"
    >
      <fieldset>
        <legend className="font-display text-2xl text-forest">{tr('What do you like thinking about?')}</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {interests.map((i) => (
            <button type="button" key={i} aria-pressed={picked.includes(i)} onClick={() => toggle(i)} className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${picked.includes(i) ? 'border-forest bg-forest text-paper' : 'border-line hover:bg-mist'}`}>
              {tr(i)}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="font-display text-2xl text-forest">{tr('A line about you')}</span>
        <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={1000} className="mt-3 w-full rounded-2xl border border-line bg-paper p-4 outline-none focus:border-leaf" placeholder={tr('I read slowly, with a pencil, and I love a good walk.')} />
      </label>

      <fieldset>
        <legend className="font-display text-2xl text-forest">{tr('Plant your first habit')}</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {practices.slice(0, 6).map((p) => (
            <label key={p.slug} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 text-sm ${habit === p.slug ? 'border-leaf bg-mist' : 'border-line'}`}>
              <input type="radio" name="habit" checked={habit === p.slug} onChange={() => setHabit(p.slug)} className="accent-[var(--color-leaf)]" />
              <span className="font-semibold">{tr(p.title)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {error && <p role="alert" className="text-sm text-btn-dark">{tr(error)}</p>}
      <button disabled={busy} className="inline-flex h-12 items-center gap-2 rounded-xl bg-btn px-7 text-sm font-bold text-white transition hover:bg-btn-dark disabled:opacity-60">
        {tr('Plant it')} <Icon name="sprout" className="size-4" />
      </button>
    </form>
  )
}
