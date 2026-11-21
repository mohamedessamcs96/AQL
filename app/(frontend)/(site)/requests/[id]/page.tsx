import type { Metadata } from 'next'
import Link from 'next/link'
import { AcceptOffer, CancelRequest, WithdrawOffer } from '../../../components/Actions'
import { Avatar } from '../../../components/Avatar'
import { Icon, type IconName } from '../../../components/Icon'
import { TaskPicture } from '../../../components/Picture'
import { ProposalForm } from '../../../components/ProposalForm'
import { ButtonLink, Label, TextLink } from '../../../components/ui'
import { getT } from '../../../i18n-server'
import { pn, requestAr, tFormat, tType } from '../../../i18n'
import { api, apiOrNotFound } from '../../../lib/api'
import { ago, due, euro, statusLabel } from '../../../lib/format'
import type { Proposal, RequestItem, Viewer } from '../../../lib/types'

export const metadata: Metadata = { title: 'Request' }

export default async function RequestPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ posted?: string }> }) {
  const { id } = await params
  const { posted } = await searchParams
  const { request: r, viewer } = await apiOrNotFound<{ request: RequestItem; viewer: Viewer }>(`/requests/${id}`)
  const { locale: L, t, tr } = await getT()
  const q = t.req
  const role = viewer?.role ?? null
  const mine = role === 'asker'
  const open = r.status === 'open'
  // The asker sees every offer on their open request.
  const offers = mine && open ? (await api<{ proposals: Proposal[] }>(`/requests/${id}/proposals`)).proposals.filter((p) => p.status === 'pending') : []
  const ar = L === 'ar' ? requestAr[r.id] : undefined
  const title = ar?.title ?? r.title
  const type = tType(L, r.type)
  const format = tFormat(L, r.format)
  const here = `/requests/${r.id}`

  const facts: { icon: IconName; value: string; label: string }[] = [
    { icon: 'wallet', value: euro(r.budget), label: q.fixed },
    { icon: 'clock', value: due(r.due, L), label: q.dueL },
    { icon: 'doc', value: format, label: q.format },
    { icon: 'briefcase', value: type, label: q.type },
    { icon: 'send', value: `${r.proposals} ${q.offers}`, label: q.soFar },
    { icon: 'shield', value: q.held, label: q.payment },
  ]

  return (
    <main className="wide-col mx-auto px-5 pb-16 sm:px-8">
      {posted && mine && (
        <p role="status" className="mt-8 rounded-xl border border-forest/30 bg-mist px-5 py-4 text-forest">
          {tr('Your request is out. Offers from real people usually arrive within a day. We will let you know.')}
        </p>
      )}
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-14">
        <div>
          <TaskPicture type={r.type} className="h-48 w-full sm:h-60" />
          <h1 className="mt-8 text-4xl sm:text-5xl">{title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span>{tr('Posted')} {ago(r.createdAt, L)}</span>
            <span className="flex items-center gap-1"><Icon name="user" className="size-4" /> {q.anywhere}</span>
          </p>

          <h2 className="mt-10 text-2xl">{q.summary}</h2>
          <p className="mt-2 whitespace-pre-line text-lg leading-relaxed">{ar?.brief ?? r.brief}</p>

          <dl className="mt-10 grid gap-x-8 gap-y-8 border-y border-line py-8 sm:grid-cols-2 lg:grid-cols-3">
            {facts.map((f) => (
              <div key={f.label} className="flex gap-3">
                <span className="mt-1 text-forest"><Icon name={f.icon} className="size-6" /></span>
                <div>
                  <dd className="font-semibold">{f.value}</dd>
                  <dt className="text-sm text-muted">{f.label}</dt>
                </div>
              </div>
            ))}
          </dl>

          <h2 className="mt-10 text-2xl">{q.activity}</h2>
          <p className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm text-muted">
            <span>{q.offersL}: <b className="text-ink">{r.proposals}</b></span>
            <span>{q.status}: <b className="text-ink">{statusLabel(r.status, L)}</b></span>
            {r.updatedAt !== r.createdAt && <span>{tr('Last update')}: <b className="text-ink">{ago(r.updatedAt, L)}</b></span>}
          </p>

          {mine && open && (
            <section className="mt-14">
              <h2 className="text-3xl">{q.offersL} ({offers.length})</h2>
              {offers.length === 0 && <p className="mt-3 text-muted">{tr('No offers yet. People usually reply within a day.')}</p>}
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {offers.map((p) => (
                  <li key={p.id} className="py-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <Link href={`/people/${p.brain.id}`} className="flex items-center gap-3 font-display text-2xl text-forest hover:underline"><Avatar person={p.brain} size="md" />{pn(L, p.brain)}</Link>
                      <span className="font-display text-2xl">{euro(p.price)} <span className="font-sans text-sm text-muted">{p.days} {tr('days')}</span></span>
                    </div>
                    <p className="mt-2 text-muted">{tr(p.coverNote)}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-6">
                      <AcceptOffer id={p.id} requestId={r.id} label={L === 'ar' ? `اقبل عرض ${pn(L, p.brain).split(' ')[0]}` : `Accept ${p.brain.name.split(' ')[0]}’s offer`} />
                      <TextLink href={`/account/messages/${r.id}?with=${p.brain.id}`}>{tr('Ask a question first')}</TextLink>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-6"><CancelRequest id={r.id} /></div>
            </section>
          )}

          {role === 'offered' && viewer?.proposal && (
            <section className="mt-14 rounded-md border border-line p-6">
              <Label>{tr('Your offer')}</Label>
              <p className="mt-1 font-display text-2xl text-forest">{euro(viewer.proposal.price)} <span className="font-sans text-sm text-muted">{viewer.proposal.days} {tr('days')}</span></p>
              <p className="mt-2 text-muted">{viewer.proposal.coverNote}</p>
              <p className="mt-3 text-sm">
                {viewer.proposal.status === 'pending' && tr('Waiting for the asker to choose.')}
                {viewer.proposal.status === 'declined' && tr('The asker chose someone else this time.')}
                {viewer.proposal.status === 'withdrawn' && tr('You withdrew this offer.')}
              </p>
              {viewer.proposal.status === 'pending' && (
                <div className="mt-4 flex flex-wrap items-center gap-6">
                  <TextLink href={`/account/messages/${r.id}`}>{tr('Message the asker')}</TextLink>
                  <WithdrawOffer id={viewer.proposal.id} />
                </div>
              )}
            </section>
          )}

          {!role && open && (
            <div id="offer" className="mt-14">
              {viewer ? (
                <ProposalForm requestId={r.id} budget={r.budget} />
              ) : (
                <p className="rounded-md border border-line p-6 text-muted">
                  <Link href={`/login?next=${encodeURIComponent(here)}`} className="font-semibold text-forest underline underline-offset-4">{tr('Log in')}</Link> {tr('to send an offer. New here?')}{' '}
                  <Link href={`/signup?next=${encodeURIComponent(here)}`} className="font-semibold text-forest underline underline-offset-4">{tr('Join')}</Link>
                </p>
              )}
            </div>
          )}
        </div>

        <aside className="self-start rounded-2xl border border-line bg-paper p-6 lg:sticky lg:top-6">
          {(role === 'asker' || role === 'helper') && !open ? (
            <>
              <h2 className="text-3xl">{r.status === 'completed' ? tr('This job is finished') : q.underway}</h2>
              <p className="mt-2 text-sm text-muted">{statusLabel(r.status, L)}</p>
              {r.status !== 'cancelled' && <div className="mt-5"><ButtonLink href={`/account/work/${r.id}`}>{q.room}</ButtonLink></div>}
            </>
          ) : !open ? (
            <>
              <h2 className="text-3xl">{r.status === 'cancelled' ? tr('This request was cancelled') : r.status === 'completed' ? tr('This job is finished') : q.underway}</h2>
              <p className="mt-4 text-sm text-muted">{tr('It is no longer taking offers.')}</p>
              <div className="mt-5"><ButtonLink href="/requests">{tr('See open requests')}</ButtonLink></div>
            </>
          ) : (
            <>
              <h2 className="text-3xl">{mine ? q.yours : `${q.think} ${euro(r.budget)}`}</h2>
              {!role && <div className="mt-5"><ButtonLink href="#offer">{q.send}</ButtonLink></div>}
              <p className="mt-4 text-sm text-muted">{q.safe}</p>
            </>
          )}
          <div className="mt-6 border-t border-line pt-5">
            <Label>{q.about}</Label>
            <div className="mt-3 flex items-center gap-3">
              <Avatar person={r.client} size="lg" />
              <div>
                <TextLink href={`/people/${r.client.id}`}>{pn(L, r.client)}</TextLink>
                <p className="text-sm text-muted">{tr(r.client.headline)}</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  )
}
