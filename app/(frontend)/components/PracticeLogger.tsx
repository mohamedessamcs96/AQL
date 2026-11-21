'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { call, explain, localDay } from '../lib/client'
import { Sprout } from './Art'
import { useTr } from './LocaleProvider'
import { Card } from './ui'

const field = 'w-full rounded-2xl border border-line bg-paper px-4 py-3 outline-none focus:border-leaf'

export function PracticeLogger({ slug, minutes, seeds, loggedIn, doneToday }: { slug: string; minutes: number; seeds: number; loggedIn: boolean; doneToday: boolean }) {
  const tr = useTr()
  const router = useRouter()
  const [running, setRunning] = useState(false)
  const [left, setLeft] = useState(minutes * 60)
  const [note, setNote] = useState('')
  const [result, setResult] = useState<{ seeds: number; streak: number; total: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [running])

  if (result || doneToday)
    return (
      <Card className="flex flex-col items-center py-10 text-center">
        <Sprout className="size-20" />
        {result ? (
          <>
            <h2 className="font-display text-4xl text-forest">+{result.seeds} {tr('seeds')}</h2>
            <p className="mt-2 text-muted">{tr('Planted. See you tomorrow.')} {result.streak > 1 && <>{result.streak} {tr('days in a row')}.</>}</p>
          </>
        ) : (
          <>
            <h2 className="font-display text-3xl text-forest">{tr('Done for today')}</h2>
            <p className="mt-2 text-muted">{tr('You already logged this today. See you tomorrow.')}</p>
          </>
        )}
        <Link href="/practices" className="mt-6 text-sm font-semibold text-forest underline underline-offset-4">{tr('Try another practice')}</Link>
      </Card>
    )

  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')

  return (
    <Card className="space-y-5">
      <div className="text-center">
        <p className="font-display text-7xl tabular-nums text-forest" aria-live="off">{mm}:{ss}</p>
        <button type="button" onClick={() => setRunning(!running)} className="mt-3 h-11 rounded-md bg-mist px-6 text-sm font-bold text-forest transition hover:bg-moss">
          {running ? tr('Pause') : left === minutes * 60 ? tr('Start timer') : tr('Resume')}
        </button>
      </div>
      <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} aria-label={tr('Note')} className={field} placeholder={tr('A note for yourself (optional)')} />
      {error && <p role="alert" className="text-sm text-btn-dark">{tr(error)}</p>}
      {loggedIn ? (
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            setError('')
            try {
              const r = await call<{ seeds: number; roots: { streak: number; seeds: number } }>(`/practices/${slug}/log`, { body: { note, day: localDay() } })
              setResult({ seeds: r.seeds, streak: r.roots.streak, total: r.roots.seeds })
              setRunning(false)
              router.refresh()
            } catch (e) {
              setError(explain(e))
              setBusy(false)
            }
          }}
          className="h-12 w-full rounded-xl bg-btn text-sm font-bold text-white transition hover:bg-btn-dark disabled:opacity-60"
        >
          {tr('I did it')} (+{seeds} {tr('seeds')})
        </button>
      ) : (
        <Link href={`/login?next=/practices/${slug}`} className="grid h-12 w-full place-items-center rounded-xl bg-btn text-sm font-bold text-white transition hover:bg-btn-dark">
          {tr('Log in to plant your seeds')}
        </Link>
      )}
    </Card>
  )
}
