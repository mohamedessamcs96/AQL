'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { call } from '../lib/client'
import { Icon } from './Icon'
import { useLocale } from './LocaleProvider'

// Leaves instead of hearts. Saved on the server; asks visitors to log in first.
export function LikeButton({ postId, count, liked: initial, label, loggedIn }: { postId: string; count: number; liked: boolean; label: string; loggedIn: boolean }) {
  const router = useRouter()
  const here = usePathname()
  const [liked, setLiked] = useState(initial)
  const [n, setN] = useState(count)
  const ar = useLocale() === 'ar'

  return (
    <button
      type="button"
      aria-pressed={liked}
      aria-label={ar ? `امنح ورقة لـ ${label}` : `Give a leaf to ${label}`}
      onClick={async () => {
        if (!loggedIn) return router.push(`/login?next=${encodeURIComponent(here)}`)
        // Show it straight away, then keep what the server says.
        setLiked(!liked)
        setN(n + (liked ? -1 : 1))
        try {
          const { post } = await call<{ post: { leaves: number; leafedByMe: boolean } }>(`/posts/${postId}/leaf`, { body: {} })
          setLiked(post.leafedByMe)
          setN(post.leaves)
        } catch {
          setLiked(liked)
          setN(n)
        }
      }}
      className="-mx-2 flex h-10 items-center gap-1.5 rounded-md px-2 text-sm font-semibold transition hover:bg-mist active:scale-95"
    >
      <span key={String(liked)} className={liked ? 'animate-pop text-leaf' : ''}>
        <Icon name="leaf" filled={liked} className="size-[1.15rem]" />
      </span>
      {n}
    </button>
  )
}
