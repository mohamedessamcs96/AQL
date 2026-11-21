import type { Metadata } from 'next'
import Link from 'next/link'
import { Avatar } from '../../../../components/Avatar'
import { Conversation } from '../../../../components/Conversation'
import { getT } from '../../../../i18n-server'
import { pn, requestAr } from '../../../../i18n'
import { apiOrNotFound, requireViewer } from '../../../../lib/api'
import type { Message, Person, RequestItem } from '../../../../lib/types'

export const metadata: Metadata = { title: 'Messages' }

export default async function Messages({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ with?: string }> }) {
  const { id } = await params
  const sp = await searchParams
  const to = sp.with && /^[\w-]{1,80}$/.test(sp.with) ? sp.with : undefined
  await requireViewer(`/account/messages/${id}${to ? `?with=${to}` : ''}`)
  const { locale: L, tr } = await getT()
  const [{ request: r }, thread] = await Promise.all([
    apiOrNotFound<{ request: RequestItem }>(`/requests/${id}`),
    apiOrNotFound<{ with: Person; messages: Message[] }>(`/requests/${id}/messages${to ? `?with=${to}` : ''}`),
  ])
  const title = (L === 'ar' ? requestAr[r.id]?.title : undefined) ?? r.title

  return (
    <main className="prose-col mx-auto px-5 pb-16 pt-12 sm:px-8 sm:pt-16">
      <Link href="/account#messages" className="text-sm font-semibold text-forest underline underline-offset-4">{tr('All messages')}</Link>
      <header className="mt-6 flex items-center gap-4">
        <Avatar person={thread.with} size="lg" />
        <div>
          <h1 className="text-4xl">{pn(L, thread.with)}</h1>
          <p className="text-muted">{tr('About')} <Link href={`/requests/${r.id}`} className="text-forest underline underline-offset-4">{title}</Link></p>
        </div>
      </header>
      <div className="mt-8">
        <Conversation requestId={r.id} other={thread.with} messages={thread.messages} locale={L} to={to} empty={tr('No messages yet. Say hello.')} />
      </div>
    </main>
  )
}
