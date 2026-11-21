import type { Metadata } from 'next'
import { OnboardingForm } from '../../components/OnboardingForm'
import { getT } from '../../i18n-server'
import { api, requireViewer } from '../../lib/api'
import type { Practice } from '../../lib/types'

export const metadata: Metadata = { title: 'Welcome' }

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  await requireViewer('/onboarding')
  const { next } = await searchParams
  const { tr } = await getT()
  const { practices } = await api<{ practices: Practice[] }>('/practices')
  const safe = next && next.startsWith('/') && !next.startsWith('//') ? next : undefined
  return (
    <main className="prose-col mx-auto px-5 pb-16 pt-16 sm:px-8 sm:pt-24">
      <p className="text-sm font-semibold text-muted">{tr('welcome, nearly there')}</p>
      <h1 className="mb-8 text-5xl">{tr('Let’s get your Tree started')}</h1>
      <OnboardingForm practices={practices.map(({ slug, title }) => ({ slug, title }))} next={safe} />
    </main>
  )
}
