import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { ReviewForm } from '../../../../../components/ReviewForm'
import { PageHeader } from '../../../../../components/ui'
import { getT } from '../../../../../i18n-server'
import { pn, requestAr } from '../../../../../i18n'
import { apiOrNotFound, requireViewer } from '../../../../../lib/api'
import type { RequestItem, Viewer } from '../../../../../lib/types'

export const metadata: Metadata = { title: 'Review & pay' }

export default async function Review({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireViewer(`/account/work/${id}/review`)
  const { locale: L, tr } = await getT()
  const { request: r, viewer } = await apiOrNotFound<{ request: RequestItem; viewer: Viewer }>(`/requests/${id}`)
  if (!r.brain || viewer?.role !== 'asker') notFound()
  // Only delivered work can be approved; otherwise go back to the job room.
  if (r.status !== 'delivered') redirect(`/account/work/${id}`)
  return (
    <main className="prose-col mx-auto px-5 pb-16 sm:px-8">
      <PageHeader eyebrow={tr('One last thing')} title={tr('Review & pay')}>{(L === 'ar' ? requestAr[r.id]?.title : undefined) ?? r.title}</PageHeader>
      <ReviewForm requestId={r.id} brain={pn(L, r.brain)} amount={r.budget} />
    </main>
  )
}
