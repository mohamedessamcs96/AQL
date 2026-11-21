'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { postKinds } from '../data'
import { call, explain } from '../lib/client'
import type { Person, Post } from '../lib/types'
import { Avatar } from './Avatar'
import { Icon } from './Icon'
import { useTr } from './LocaleProvider'
import { PostCard } from './PostCard'

const KINDS_KEY = 'bb-feed-kinds'

type Page = { posts: Post[]; counts: Record<string, number>; next: string | null }

const remembered = (): string[] => {
  try {
    const v = localStorage.getItem(KINDS_KEY)
    return v ? (JSON.parse(v) as string[]) : []
  } catch {
    return []
  }
}

// Shrink a picked photo before it is sent: at most 1600px wide, as a JPEG.
const shrink = (file: File) =>
  new Promise<Blob>((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(img.src)
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not read that photo'))), 'image/jpeg', 0.82)
    }
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })

export function CommunityFeed({ initial, viewer, circles = [] }: { initial: Page; viewer: Person | null; circles?: { id: string; name: string }[] }) {
  const tr = useTr()
  const [page, setPage] = useState<Page>(initial)
  const [shown, setShown] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [kind, setKind] = useState('')
  const [circle, setCircle] = useState('')
  const [text, setText] = useState('')
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const load = async (kinds: string[], before?: string) => {
    setLoading(true)
    try {
      const q = new URLSearchParams({ ...(kinds.length ? { kinds: kinds.join(',') } : {}), ...(before ? { before } : {}) })
      const next = await call<Page>(`/posts?${q}`)
      setPage((p) => (before ? { ...next, posts: [...p.posts, ...next.posts] } : next))
    } catch (e) {
      setError(explain(e))
    } finally {
      setLoading(false)
    }
  }

  // Bring back the kinds this person chose last time.
  useEffect(() => {
    const saved = remembered()
    if (saved.length) {
      setShown(saved)
      void load(saved)
    }
  }, [])

  const choose = (next: string[]) => {
    setShown(next)
    try { localStorage.setItem(KINDS_KEY, JSON.stringify(next)) } catch {}
    void load(next)
  }
  const toggle = (k: string) => choose(shown.includes(k) ? shown.filter((x) => x !== k) : [...shown, k])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim() || !kind) return
    setBusy(true)
    setError('')
    try {
      const form = new FormData()
      form.append('kind', kind)
      form.append('text', text.trim())
      if (circle) form.append('circle', circle)
      if (photo) form.append('photo', photo.blob, 'photo.jpg')
      await call('/posts', { form })
      setText('')
      setCircle('')
      if (photo) URL.revokeObjectURL(photo.url)
      setPhoto(null)
      const kinds = shown.length && !shown.includes(kind) ? [...shown, kind] : shown
      if (kinds !== shown) choose(kinds)
      else await load(kinds)
    } catch (err) {
      setError(explain(err))
    } finally {
      setBusy(false)
    }
  }

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      const blob = await shrink(f)
      setPhoto({ blob, url: URL.createObjectURL(blob) })
    } catch {
      setError('Could not read that photo')
    }
  }

  const remove = async (id: string) => {
    if (!window.confirm(tr('Delete this post?'))) return
    try {
      await call(`/posts/${id}`, { method: 'DELETE' })
      setPage((p) => ({ ...p, posts: p.posts.filter((x) => x.id !== id) }))
    } catch (err) {
      setError(explain(err))
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[15rem_1fr]">
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <p className="text-sm font-semibold text-ink">{tr('Show only')}</p>
        <ul className="mt-3 flex flex-wrap gap-2 lg:flex-col lg:gap-1" role="group" aria-label={tr('Show only')}>
          {postKinds.map((k) => (
            <li key={k}>
              <button
                type="button"
                aria-pressed={shown.includes(k)}
                onClick={() => toggle(k)}
                className={`flex w-full items-center justify-between gap-3 rounded-full border px-4 py-2 text-sm font-semibold transition lg:rounded-md ${shown.includes(k) ? 'border-forest bg-forest text-paper' : 'border-line text-forest hover:bg-mist'}`}
              >
                <span>{tr(k)}</span>
                <span className={shown.includes(k) ? 'text-moss' : 'text-muted'}>{page.counts[k] ?? 0}</span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => choose([])} disabled={shown.length === 0} className="mt-3 text-sm font-semibold text-forest underline underline-offset-4 decoration-moss disabled:opacity-40">
          {shown.length === 0 ? tr('All kinds') : tr('Clear')}
        </button>
        <p className="mt-5 text-sm text-muted">{tr('Quiet by design: choose only the kinds of posts you want to see. Your choice is remembered.')}</p>
      </aside>

      <div className="space-y-5">
        {viewer ? (
          <form onSubmit={submit} className="rounded-2xl border border-line bg-paper p-4">
            <div className="flex gap-3">
              <Avatar person={viewer} />
              <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} rows={2} aria-label={tr('Share something')} placeholder={tr('What did you make, read or notice today?')} className="min-h-14 flex-1 resize-none bg-transparent pt-2 outline-none placeholder:text-muted" />
            </div>
            {photo && (
              <div className="relative mt-3 ms-13">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt={tr('What they made')} className="max-h-64 rounded-xl object-cover" />
                <button type="button" onClick={() => { URL.revokeObjectURL(photo.url); setPhoto(null) }} aria-label={tr('Remove photo')} className="absolute end-2 top-2 grid size-8 place-items-center rounded-full bg-paper/90 text-ink shadow"><Icon name="close" className="size-4" /></button>
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={pick} className="hidden" />
              <button type="button" onClick={() => fileRef.current?.click()} className="flex h-9 items-center gap-1.5 rounded-xl border border-line bg-paper px-3 text-xs font-bold text-forest hover:border-forest">
                <Icon name="download" className="size-4 rotate-180" /> {tr('Add a photo of what you made')}
              </button>
              {circles.length > 0 && (
                <select value={circle} onChange={(e) => setCircle(e.target.value)} aria-label={tr('Share in a circle')} className="h-9 rounded-xl border border-line bg-paper px-2 text-xs font-semibold text-forest">
                  <option value="">{tr('No circle')}</option>
                  {circles.map((c) => <option key={c.id} value={c.id}>{tr(c.name)}</option>)}
                </select>
              )}
              <span className="text-xs font-semibold text-muted">{tr('Pick a kind, then share')}</span>
              {postKinds.map((k) => (
                <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(k)} className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${kind === k ? 'bg-forest text-paper' : 'bg-paper text-forest hover:bg-moss'}`}>{tr(k)}</button>
              ))}
              <button disabled={busy || !text.trim() || !kind} className="ms-auto h-10 rounded-xl bg-btn px-6 text-sm font-semibold text-paper disabled:opacity-40">{busy ? tr('Sharing…') : tr('Share')}</button>
            </div>
            {error && <p role="alert" className="mt-2 text-sm text-btn-dark">{tr(error)}</p>}
          </form>
        ) : (
          <p className="rounded-2xl border border-line bg-paper p-5 text-muted">
            <Link href="/login?next=/news" className="font-semibold text-forest underline underline-offset-4">{tr('Log in')}</Link> {tr('to share what you made, read or noticed.')}
          </p>
        )}

        {page.posts.map((p) => <PostCard key={p.id} p={p} viewerId={viewer?.id} onDelete={remove} />)}
        {!loading && page.posts.length === 0 && <p className="py-12 text-center text-lg text-muted">{tr('No posts of this kind yet. Be the first.')}</p>}
        {page.next && (
          <div className="text-center">
            <button type="button" disabled={loading} onClick={() => load(shown, page.next!)} className="h-11 rounded-xl border border-line bg-paper px-6 text-sm font-semibold text-forest hover:border-forest disabled:opacity-50">
              {loading ? tr('Loading…') : tr('Show older posts')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
