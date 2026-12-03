import type { Metadata } from 'next'
import { AuthForm } from '../../components/AuthForm'
import { redirect } from 'next/navigation'
import { getT } from '../../i18n-server'
import { getViewer } from '../../lib/api'

export const metadata: Metadata = { title: 'Join' }

export default async function Page() {
  if (await getViewer()) redirect('/account')
  const { tr } = await getT()
  return (
    <main className="prose-col mx-auto px-5 pb-16 pt-16 sm:px-8 sm:pt-24">
      <h1 className="mt-2 text-5xl">{tr('Join Human Intelligence')}</h1>
      <p className="mb-8 mt-2 text-muted">{tr('Plant your account. It takes a minute.')}</p>
      <AuthForm mode="signup" />
    </main>
  )
}
