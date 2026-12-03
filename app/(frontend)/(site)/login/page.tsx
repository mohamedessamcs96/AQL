import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '../../components/AuthForm'
import { getT } from '../../i18n-server'
import { getViewer } from '../../lib/api'

export const metadata: Metadata = { title: 'Log in' }

export default async function Page() {
  if (await getViewer()) redirect('/account')
  const { tr } = await getT()
  return (
    <main className="prose-col mx-auto px-5 pb-16 pt-16 sm:px-8 sm:pt-24">
      <h1 className="mt-2 text-5xl">{tr('Welcome back')}</h1>
      <p className="mb-8 mt-2 text-muted">{tr('Good to see you. Your Tree has been growing.')}</p>
      <AuthForm mode="login" />
      {process.env.NODE_ENV !== 'production' && (
        <p className="mt-8 rounded-xl bg-mist px-4 py-3 text-sm text-muted">
          {tr('Trying it out? Log in as')} <b className="text-ink">nora@humanintelligence.test</b> {tr('(asks for help) or')} <b className="text-ink">maya@humanintelligence.test</b> {tr('(a helper). The password is')} <b className="text-ink">human-demo</b>.
        </p>
      )}
    </main>
  )
}
