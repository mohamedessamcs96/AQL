'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { call, explain } from '../lib/client'
import { askToInstallAfterLogin } from './InstallPrompt'
import { useTr } from './LocaleProvider'

const roles = [
  { value: 'client', label: 'I need things thought through', hint: 'Asker' },
  { value: 'brain', label: 'I want to earn by thinking', hint: 'Brain' },
  { value: 'both', label: 'Both', hint: 'Asker and Brain' },
]

const field = 'h-12 w-full rounded-2xl border border-line bg-paper px-4 text-ink outline-none placeholder:text-muted/70 focus:border-leaf'

/** Only follow "next" back to a page on this site. */
const safeNext = (v: string | null) => (v && v.startsWith('/') && !v.startsWith('//') ? v : null)

export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const tr = useTr()
  const router = useRouter()
  const next = safeNext(useSearchParams().get('next'))
  const [role, setRole] = useState('both')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const signup = mode === 'signup'

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      await call(`/auth/${mode}`, {
        body: signup
          ? { name: f.get('name'), email: f.get('email'), password: f.get('password'), role }
          : { email: f.get('email'), password: f.get('password') },
      })
      askToInstallAfterLogin()
      router.push(signup ? `/onboarding${next ? `?next=${encodeURIComponent(next)}` : ''}` : next ?? '/account')
      router.refresh()
    } catch (err) {
      setError(explain(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {signup && (
        <label className="block">
          <span className="mb-1 block text-sm font-bold">{tr('Your name')}</span>
          <input name="name" required minLength={2} className={field} placeholder="Nora Adams" autoComplete="name" />
        </label>
      )}
      <label className="block">
        <span className="mb-1 block text-sm font-bold">{tr('Email')}</span>
        <input name="email" required type="email" className={field} placeholder="you@example.com" autoComplete="email" />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-bold">{tr('Password')}</span>
        <input name="password" required minLength={signup ? 8 : 1} type="password" className={field} autoComplete={signup ? 'new-password' : 'current-password'} />
        {signup && <span className="mt-1 block text-xs text-muted">{tr('At least 8 characters')}</span>}
      </label>

      {signup && (
        <fieldset>
          <legend className="mb-2 text-sm font-bold">{tr('What brings you here?')}</legend>
          <div className="space-y-2">
            {roles.map((r) => (
              <label key={r.value} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition ${role === r.value ? 'border-leaf bg-mist' : 'border-line hover:bg-card'}`}>
                <input type="radio" name="role" value={r.value} checked={role === r.value} onChange={() => setRole(r.value)} className="accent-[var(--color-leaf)]" />
                <span className="text-sm">
                  <span className="block font-semibold">{tr(r.label)}</span>
                  <span className="text-muted">{tr(r.hint)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {error && <p role="alert" className="rounded-xl border border-btn/40 bg-btn/5 px-4 py-3 text-sm text-ink">{tr(error)}</p>}

      <button disabled={busy} className="h-12 w-full rounded-xl bg-btn text-sm font-bold text-white transition hover:bg-btn-dark active:scale-[0.99] disabled:opacity-60">
        {busy ? tr('One moment…') : signup ? tr('Create my account') : tr('Log in')}
      </button>
      <p className="text-center text-sm text-muted">
        {signup ? tr('Already a member?') : tr('New here?')}{' '}
        <Link href={`${signup ? '/login' : '/signup'}${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-bold text-leaf hover:underline">
          {signup ? tr('Log in') : tr('Join')}
        </Link>
      </p>
    </form>
  )
}
