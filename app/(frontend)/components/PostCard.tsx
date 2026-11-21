'use client'

import Link from 'next/link'
import { pn } from '../i18n'
import { ago } from '../lib/format'
import type { Post } from '../lib/types'
import { Avatar } from './Avatar'
import { Icon } from './Icon'
import { LikeButton } from './LikeButton'
import { useLocale, useTr } from './LocaleProvider'
import { Chip } from './ui'

export function PostCard({ p, viewerId, onDelete }: { p: Post; viewerId?: string | null; onDelete?: (id: string) => void }) {
  const tr = useTr()
  const L = useLocale()
  const mine = viewerId === p.author.id
  return (
    <article id={`post-${p.id}`} className="scroll-mt-24 rounded-3xl border border-line bg-paper p-5">
      <div className="flex items-center gap-3">
        <Link href={`/people/${p.author.id}`}><Avatar person={p.author} /></Link>
        <div className="min-w-0 flex-1">
          <Link href={`/people/${p.author.id}`} className="text-sm font-bold hover:underline">{pn(L, p.author)}</Link>
          <p className="flex flex-wrap gap-x-3 text-xs text-muted">
            <time dateTime={p.createdAt}>{ago(p.createdAt, L)}</time>
            {p.circle && <Link href={`/journal/circles/${p.circle.id}`} className="hover:underline">{tr(p.circle.name)}</Link>}
          </p>
        </div>
        <Chip>{tr(p.kind)}</Chip>
      </div>
      <p className="mt-3 whitespace-pre-line text-ink">{tr(p.text)}</p>
      {p.photoUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.photoUrl} alt={tr('What they made')} loading="lazy" className="mt-4 aspect-[16/9] w-full rounded-2xl object-cover" />
      )}
      {p.proof && <p className="mt-3 flex items-center gap-1 text-xs font-bold text-accent"><Icon name="shield" className="size-4" />{tr('Verified human')} · {tr(p.proof)}</p>}
      <div className="mt-3 flex items-center gap-5 text-muted">
        <LikeButton postId={p.id} count={p.leaves} liked={p.leafedByMe} label={pn(L, p.author)} loggedIn={Boolean(viewerId)} />
        {mine && onDelete && (
          <button type="button" onClick={() => onDelete(p.id)} className="ms-auto text-sm font-semibold text-muted hover:text-ink hover:underline">{tr('Delete')}</button>
        )}
      </div>
    </article>
  )
}
