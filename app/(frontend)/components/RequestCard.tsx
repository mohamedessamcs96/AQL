import Link from 'next/link'
import { dict, pn, requestAr, tFormat, tType, type Locale } from '../i18n'
import { due, euro } from '../lib/format'
import type { RequestItem } from '../lib/types'
import { Avatar } from './Avatar'
import { TaskPicture } from './Picture'
import { Meta } from './ui'

// A row in a list, not a card.
export function RequestCard({ r, locale = 'en' }: { r: RequestItem; locale?: Locale }) {
  const t = dict[locale].req
  const ar = locale === 'ar' ? requestAr[r.id] : undefined
  return (
    <Link href={`/requests/${r.id}`} className="grid gap-1 border-b border-line py-7 transition hover:bg-mist sm:grid-cols-[9rem_1fr_auto] sm:items-center sm:gap-8 sm:px-4 sm:-mx-4">
      <TaskPicture type={r.type} className="h-32 w-full sm:h-24 sm:w-36" />
      <div>
        <Meta items={[tType(locale, r.type), tFormat(locale, r.format), `${locale === 'ar' ? t.due : 'Due'} ${due(r.due, locale)}`]} />
        <h3 className="mt-1 text-2xl">{ar?.title ?? r.title}</h3>
        <p className="mt-1 line-clamp-2 max-w-2xl text-sm text-muted">{ar?.brief ?? r.brief}</p>
        <p className="mt-2 flex items-center gap-2 text-sm text-muted"><Avatar person={r.client} size="sm" />{t.askedBy} <span className="font-semibold text-ink">{pn(locale, r.client)}</span><span>{r.proposals} {t.offers}</span></p>
      </div>
      <p className="font-display text-3xl text-forest">{euro(r.budget)}</p>
    </Link>
  )
}
