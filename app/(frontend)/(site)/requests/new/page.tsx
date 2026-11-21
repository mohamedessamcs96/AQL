import type { Metadata } from 'next'
import { RequestComposer } from '../../../components/RequestComposer'
import { PageHeader } from '../../../components/ui'
import { getT } from '../../../i18n-server'
import { requireViewer } from '../../../lib/api'

export const metadata: Metadata = { title: 'Post a request' }

export default async function NewRequest() {
  await requireViewer('/requests/new')
  const { tr } = await getT()
  return (
    <main className="prose-col mx-auto px-5 pb-16 sm:px-8">
      <PageHeader eyebrow={tr('Four short steps')} title={tr('Post a request')}>{tr('A real person will think about it.')}</PageHeader>
      <RequestComposer />
    </main>
  )
}
