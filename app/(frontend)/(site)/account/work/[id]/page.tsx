import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { StageControl } from '../../../../components/Actions'
import { Avatar } from '../../../../components/Avatar'
import { Conversation } from '../../../../components/Conversation'
import { DeliverForm } from '../../../../components/DeliverForm'
import { ButtonLink, Meta, PageHeader, TextLink } from '../../../../components/ui'
import { getT } from '../../../../i18n-server'
import { pn, requestAr } from '../../../../i18n'
import { api, apiOrNotFound, requireViewer } from '../../../../lib/api'
import { due, euro, stages, statusLabel } from '../../../../lib/format'
import type { Message, Person, RequestItem, Viewer } from '../../../../lib/types'

export const metadata: Metadata = { title: 'Job room' }

export default async function JobRoom({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireViewer(`/account/work/${id}`)
  const { locale: L, tr } = await getT()
  const { request: r, viewer } = await apiOrNotFound<{ request: RequestItem; viewer: Viewer }>(`/requests/${id}`)
  const role = viewer?.role
  // Only the two people on the job can open its room.
  if (!r.brain || (role !== 'asker' && role !== 'helper')) notFound()
  const asker = role === 'asker'
  const other: Person = asker ? r.brain : r.client
  const [thread, delivery] = await Promise.all([
    api<{ with: Person; messages: Message[] }>(`/requests/${id}/messages${asker ? `?with=${r.brain.id}` : ''}`),
    r.status === 'in_progress' ? Promise.resolve({ delivery: null }) : api<{ delivery: string | null }>(`/requests/${id}/delivery`),
  ])
  const title = (L === 'ar' ? requestAr[r.id]?.title : undefined) ?? r.title
  const stage = r.status === 'in_progress' ? r.stage : 3
  const money =
    r.status === 'completed'
      ? asker ? `${euro(r.budget)} ${L === 'ar' ? 'دُفع' : 'paid'}` : `${euro(Math.round(r.budget * 0.9))} ${L === 'ar' ? 'لك' : 'earned'}`
      : `${euro(r.budget)} ${L === 'ar' ? 'محجوز بأمان' : 'held safely'}`

  return (
    <main className="prose-col mx-auto px-5 pb-16 sm:px-8">
      <PageHeader eyebrow={tr('Job room')} title={title}>
        <span className="flex flex-wrap items-center gap-3">
          <Avatar person={other} size="sm" />
          <Meta items={[`${asker ? (L === 'ar' ? 'مع' : 'With') : L === 'ar' ? 'لـ' : 'For'} ${pn(L, other)}`, `${L === 'ar' ? 'الموعد' : 'Due'} ${due(r.due, L)}`, money]} />
        </span>
      </PageHeader>

      <ol className="grid grid-cols-4 gap-2" aria-label={tr('Progress')}>
        {stages.map((s, i) => (
          <li key={s} aria-current={i === stage ? 'step' : undefined}>
            <span className={`block h-1 ${i <= stage ? 'bg-forest' : 'bg-moss'}`} />
            <span className={`mt-2 block text-xs font-semibold ${i === stage ? 'text-forest' : 'text-muted'}`}>{tr(s)}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-muted">{statusLabel(r.status, L)}</p>

      {r.status === 'disputed' && (
        <p role="status" className="mt-8 rounded-xl border border-btn/40 bg-btn/5 px-5 py-4">
          {asker
            ? tr('You opened a dispute. A person on our team is reading both sides and will reply within two working days. Your payment stays held.')
            : tr('The asker opened a dispute. A person on our team will contact you within two working days. The payment stays held until then.')}
        </p>
      )}

      {!asker && r.status === 'in_progress' && (
        <section className="mt-12 space-y-6">
          <div className="flex flex-wrap items-center gap-4">
            <p className="text-muted">{tr('Keep the asker in the loop as you go.')}</p>
            <StageControl id={r.id} stage={r.stage} />
          </div>
          <DeliverForm requestId={r.id} />
        </section>
      )}

      {delivery.delivery && (
        <section className="mt-12">
          <h2 className="text-3xl">{tr('The delivered work')}</h2>
          <div className="mt-4 whitespace-pre-line rounded-md border border-line p-6 text-lg leading-relaxed">{delivery.delivery}</div>
        </section>
      )}

      {asker && r.status === 'delivered' && (
        <div className="mt-8 flex flex-wrap items-center gap-6">
          <ButtonLink href={`/account/work/${r.id}/review`}>{tr('Accept, review and pay')}</ButtonLink>
          <TextLink href={`/account/work/${r.id}/dispute`}>{tr('Something’s wrong')}</TextLink>
        </div>
      )}
      {asker && r.status === 'in_progress' && (
        <p className="mt-8 text-sm text-muted">{tr('You can approve and pay once the work is delivered.')} <TextLink href={`/account/work/${r.id}/dispute`}>{tr('Something’s wrong')}</TextLink></p>
      )}
      {r.status === 'completed' && <p className="mt-8 font-semibold text-forest">{asker ? tr('You approved this work. Thank you.') : tr('The asker approved this work and the payment was released to you.')}</p>}

      <section className="mt-14">
        <h2 className="text-3xl">{tr('Conversation')}</h2>
        <div className="mt-4">
          <Conversation requestId={r.id} other={other} messages={thread.messages} locale={L} to={asker ? r.brain.id : undefined} empty={tr('No messages yet. Say hello.')} />
        </div>
      </section>
    </main>
  )
}
