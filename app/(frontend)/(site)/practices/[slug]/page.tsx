import type { Metadata } from 'next'
import { PracticeLogger } from '../../../components/PracticeLogger'
import { Meta } from '../../../components/ui'
import { getT } from '../../../i18n-server'
import { apiOrNotFound, getViewer } from '../../../lib/api'
import type { Practice as PracticeT } from '../../../lib/types'

export const metadata: Metadata = { title: 'Practice' }

export default async function Practice({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { locale: L, tr } = await getT()
  const [{ practice: p, peopleThisWeek, doneToday }, viewer] = await Promise.all([
    apiOrNotFound<{ practice: PracticeT; peopleThisWeek: number; doneToday: boolean }>(`/practices/${slug}`),
    getViewer(),
  ])

  return (
    <main className="prose-col mx-auto px-5 pb-16 sm:px-8">
      <header className="pb-8 pt-16 sm:pt-24">
        <Meta items={[tr(p.category), `${p.minutes} ${tr('min')}`, `${p.seeds} ${tr('seeds')}`]} />
        <h1 className="mt-3 text-5xl sm:text-6xl">{tr(p.title)}</h1>
        <p className="mt-4 text-xl text-muted">{tr(p.why)}</p>
        {peopleThisWeek > 0 && <p className="mt-3 text-sm text-muted">{L === 'ar' ? `${peopleThisWeek} أشخاص قاموا بها هذا الأسبوع` : `${peopleThisWeek} ${peopleThisWeek === 1 ? 'person' : 'people'} did this in the last 7 days`}</p>}
      </header>
      <h2 className="text-3xl">{tr('How')}</h2>
      <ol className="mt-3 list-decimal space-y-2 ps-6 text-lg marker:text-forest">
        {p.how.map((h) => <li key={h}>{tr(h)}</li>)}
      </ol>
      <h2 className="mb-4 mt-14 text-3xl">{tr('Log it')}</h2>
      <PracticeLogger slug={p.slug} minutes={p.minutes} seeds={p.seeds} loggedIn={Boolean(viewer)} doneToday={doneToday} />
    </main>
  )
}
