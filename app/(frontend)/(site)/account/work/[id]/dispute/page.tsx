import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { DisputeForm } from '../../../../../components/DisputeForm'
import { PageHeader } from '../../../../../components/ui'
import { getT } from '../../../../../i18n-server'
import { apiOrNotFound, requireViewer } from '../../../../../lib/api'
import type { RequestItem, Viewer } from '../../../../../lib/types'

export const metadata: Metadata = { title: 'Dispute' }

export default async function Dispute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireViewer(`/account/work/${id}/dispute`)
  const { tr } = await getT()
  const { request: r, viewer } = await apiOrNotFound<{ request: RequestItem; viewer: Viewer }>(`/requests/${id}`)
  if (viewer?.role !== 'asker') notFound()
  if (r.status !== 'in_progress' && r.status !== 'delivered') redirect(`/account/work/${id}`)
  return (
    <main className="prose-col mx-auto px-5 pb-16 sm:px-8">
      <PageHeader eyebrow={tr('We’ll look at it together')} title={tr('Something’s wrong')}>{tr('A person, not a program, will read this.')}</PageHeader>
      <DisputeForm requestId={r.id} />
    </main>
  )
}
