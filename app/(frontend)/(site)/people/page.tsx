import type { Metadata } from 'next'
import Link from 'next/link'
import { Avatar } from '../../components/Avatar'
import { Label, Meta, PageHeader, VerifiedHuman } from '../../components/ui'
import { getT } from '../../i18n-server'
import { api } from '../../lib/api'
import { euro } from '../../lib/format'
import type { Profile } from '../../lib/types'
import { pn } from '../../i18n'

export const metadata: Metadata = { title: 'People' }

export default async function People() {
  const { locale: L, t, tr } = await getT()
  const { people: brains } = await api<{ people: Profile[] }>('/people')
  return (
    <main className="wide-col mx-auto px-5 pb-16 sm:px-8">
      <PageHeader eyebrow={t.people.eyebrow} title={t.people.title}>{t.people.lead}</PageHeader>
      <ul className="border-t border-line">
        {brains.map((b) => (
          <li key={b.id}>
            <Link href={`/people/${b.id}`} className="grid items-center gap-4 border-b border-line py-7 transition hover:bg-mist sm:-mx-4 sm:grid-cols-[auto_1fr_auto] sm:gap-8 sm:px-4">
              <Avatar person={b} size="xl" />
              <div>
                <h3 className="text-3xl">{pn(L, b)}</h3>
                <Meta items={[tr(b.headline), tr(b.location)]} />
                <p className="mt-2 max-w-xl text-muted">{tr(b.bio)}</p>
                <ul className="mt-3 flex flex-wrap gap-2">{b.skills.map((s) => <li key={s} className="rounded-md border border-line px-2.5 py-1 text-sm text-ink">{tr(s)}</li>)}</ul>
              </div>
              <div className="text-sm sm:text-end">
                {b.rate && <p className="font-display text-3xl text-forest">{euro(b.rate)}<span className="font-sans text-sm text-muted"> / {t.people.hour}</span></p>}
                {b.rating && <p className="text-muted">{b.rating.toFixed(1)} {tr('out of 5')}</p>}
                {b.verified && <VerifiedHuman ar={L === 'ar'} jobs={b.jobs} />}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
