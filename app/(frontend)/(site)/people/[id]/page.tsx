import type { Metadata } from 'next'
import Link from 'next/link'
import { Avatar } from '../../../components/Avatar'
import { Rings, TreeRings } from '../../../components/Art'
import { TaskPicture } from '../../../components/Picture'
import { ButtonLink, Meta, Stars, VerifiedHuman } from '../../../components/ui'
import { getT } from '../../../i18n-server'
import { pn, tFormat, tType } from '../../../i18n'
import { apiOrNotFound, getViewer } from '../../../lib/api'
import { ago, euro, ringsFor } from '../../../lib/format'
import type { Profile, RequestItem, Review } from '../../../lib/types'

export const metadata: Metadata = { title: 'Profile' }

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { locale: L, tr } = await getT()
  const [{ person: b, reviews, work }, viewer] = await Promise.all([
    apiOrNotFound<{ person: Profile; reviews: Review[]; work: (RequestItem & { stars: number | null })[] }>(`/people/${id}`),
    getViewer(),
  ])
  const helps = b.role !== 'client'
  const first = pn(L, b).split(' ')[0]
  const rings = ringsFor(b.jobs)

  return (
    <main className="prose-col mx-auto px-5 pb-16 sm:px-8">
      <header className="flex items-center gap-6 pb-8 pt-16 sm:pt-24">
        <Avatar person={b} size="xl" />
        <div>
          <h1 className="text-5xl">{pn(L, b)}</h1>
          <Meta className="mt-2" items={[tr(b.headline), tr(b.location)].filter(Boolean)} />
          {b.verified && <p className="mt-1"><VerifiedHuman ar={L === 'ar'} jobs={b.jobs} /></p>}
        </div>
      </header>

      {b.bio && <p className="text-xl leading-relaxed">{tr(b.bio)}</p>}

      {helps && (
        <>
          <div className="mt-8 flex items-center justify-between gap-6 border-y border-line py-6">
            <div>
              {b.rate && <p className="font-display text-4xl text-forest">{euro(b.rate)}<span className="font-sans text-base text-muted"> / {L === 'ar' ? 'ساعة' : 'hour'}</span></p>}
              <Meta items={[b.rating ? `${b.rating.toFixed(1)} ${tr('out of 5')}` : tr('No reviews yet'), `${b.jobs} ${tr('finished jobs')}`]} />
            </div>
            <div className="flex items-center gap-4"><TreeRings rings={rings} /><span className="text-sm text-muted">{rings} {tr('rings')}</span></div>
          </div>
          {b.skills.length > 0 && <ul className="mt-6 flex flex-wrap gap-2">{b.skills.map((s) => <li key={s} className="rounded-md border border-line px-2.5 py-1 text-sm">{tr(s)}</li>)}</ul>}
          {viewer?.id !== b.id && (
            <div className="mt-6">
              <ButtonLink href="/requests/new">{L === 'ar' ? `اطلب من ${first}` : `Ask ${first}`}</ButtonLink>
              <p className="mt-2 text-sm text-muted">{L === 'ar' ? `انشر طلبك، ويمكن لـ${first} أن يرسل لك عرضًا.` : `Post your request and ${first} can send you an offer.`}</p>
            </div>
          )}

          <section className="mt-16">
            <h2 className="text-3xl">{tr('Finished work')}</h2>
            {work.length === 0 && <p className="mt-3 text-muted">{tr('Samples will appear here as jobs are finished.')}</p>}
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {work.map((w) => (
                <li key={w.id} className="flex items-center gap-4 py-5">
                  <TaskPicture type={w.type} className="h-14 w-20" />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xl">{tr(w.title)}</h3>
                    <Meta items={[tType(L, w.type), tFormat(L, w.format), ago(w.updatedAt, L)]} />
                  </div>
                  {w.stars && <Stars value={w.stars} />}
                </li>
              ))}
            </ul>
          </section>

          <div className="my-14 flex justify-center"><Rings /></div>

          <section>
            <h2 className="text-3xl">{tr('What people said')}</h2>
            {reviews.length === 0 && <p className="mt-3 text-muted">{tr('No reviews yet.')}</p>}
            <ul className="mt-4 space-y-8">
              {reviews.filter((r) => r.text).map((r) => (
                <li key={r.id}>
                  <blockquote className="font-display text-2xl leading-snug text-forest">“{tr(r.text)}”</blockquote>
                  <div className="mt-2"><Meta items={[<Link key="a" href={`/people/${r.author.id}`} className="hover:underline">{pn(L, r.author)}</Link>, `${r.stars}/5`, r.feltHuman ? tr('felt human') : '', ago(r.createdAt, L)].filter(Boolean)} /></div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      {!helps && <p className="mt-10 text-muted">{tr('Asks for help on Human Intelligence.')}</p>}
    </main>
  )
}
