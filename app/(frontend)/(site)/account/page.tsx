import type { Metadata } from 'next'
import Link from 'next/link'
import { AccountSettings } from '../../components/AccountSettings'
import { LogoutButton, MarkAllRead } from '../../components/Actions'
import { Avatar } from '../../components/Avatar'
import { Rings, TreeRings } from '../../components/Art'
import { Label, Meta, Section, TextLink } from '../../components/ui'
import { getT } from '../../i18n-server'
import { pn, requestAr } from '../../i18n'
import { api, requireViewer } from '../../lib/api'
import { ago, due, euro, ringsFor, stages, statusLabel } from '../../lib/format'
import { notificationText } from '../../lib/notification-text'
import type { Notification, RequestItem, Roots, Thread, Wallet } from '../../lib/types'

export const metadata: Metadata = { title: 'Your work' }

type Work = { asked: RequestItem[]; doing: RequestItem[]; offers: { id: string; status: string; price: number; request: RequestItem }[] }

export default async function Account() {
  const me = await requireViewer('/account')
  const { locale: L, tr } = await getT()
  const [work, { threads }, notes, wallet, roots] = await Promise.all([
    api<Work>('/me/work'),
    api<{ threads: Thread[] }>('/me/threads'),
    api<{ notifications: Notification[]; unread: number }>('/me/notifications'),
    api<Wallet>('/me/wallet'),
    api<Roots>(`/me/roots`),
  ])
  const helps = me.role !== 'client'
  const title = (r: RequestItem) => (L === 'ar' ? requestAr[r.id]?.title : undefined) ?? r.title
  const asked = work.asked.filter((r) => r.status !== 'cancelled' && r.status !== 'completed')
  const doing = work.doing.filter((r) => r.status !== 'completed')
  const finished = [...work.asked, ...work.doing].filter((r) => r.status === 'completed').length
  const pendingOffers = work.offers.filter((o) => o.status === 'pending' && o.request.status === 'open')
  const days = L === 'ar' ? ['ن', 'ث', 'ر', 'خ', 'ج', 'س', 'ح'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S']
  const unreadThreads = threads.filter((t) => t.unread > 0).length

  const row = 'grid gap-1 border-b border-line py-5 transition hover:bg-mist sm:-mx-4 sm:grid-cols-[1fr_auto] sm:items-baseline sm:px-4'

  return (
    <main>
      <div className="wide-col mx-auto px-5 pb-6 pt-16 sm:px-8 sm:pt-24">
        <div className="flex flex-wrap items-center gap-6">
          <Avatar person={me} size="xl" />
          <div className="min-w-0 flex-1 basis-48">
            <Label>{tr('Your account')}</Label>
            <h1 className="mt-1 text-5xl sm:text-6xl">{pn(L, me)}</h1>
            <p className="text-muted">{tr(me.headline) || me.email}</p>
          </div>
          {helps && <div className="flex items-center gap-3 text-sm text-muted"><TreeRings rings={ringsFor(me.jobs)} className="size-16" />{ringsFor(me.jobs)} {tr('rings')}</div>}
        </div>
        <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
          {[['work', 'Work'], ['messages', unreadThreads ? `${tr('Messages')} (${unreadThreads})` : 'Messages'], ['notifications', notes.unread ? `${tr('Notifications')} (${notes.unread})` : 'Notifications'], ['money', 'Money and seeds'], ['settings', 'Settings']].map(([id, label]) => (
            <a key={id} href={`#${id}`} className="text-forest underline underline-offset-4 decoration-moss">{tr(label)}</a>
          ))}
          <LogoutButton />
        </nav>
      </div>

      <Section title={tr('Work')}>
        <div id="work" className="scroll-mt-24" />
        <h3 className="text-2xl">{tr('You asked')}</h3>
        {asked.length === 0 && <p className="mt-3 text-muted">{tr('Nothing yet.')} <TextLink href="/requests/new">{tr('Post a request')}</TextLink></p>}
        <ul className="mt-3 border-t border-line">
          {asked.map((r) => (
            <li key={r.id}>
              <Link href={r.status === 'open' ? `/requests/${r.id}` : `/account/work/${r.id}`} className={row}>
                <div>
                  <Meta items={[r.brain ? `${L === 'ar' ? 'مع' : 'With'} ${pn(L, r.brain)}` : `${r.proposals} ${L === 'ar' ? 'عروض' : r.proposals === 1 ? 'offer' : 'offers'}`, `${L === 'ar' ? 'الموعد' : 'Due'} ${due(r.due, L)}`]} />
                  <p className="mt-1 font-display text-2xl text-forest">{title(r)}</p>
                </div>
                <p className="text-sm text-muted">{r.status === 'in_progress' ? `${tr(stages[r.stage])}, ${L === 'ar' ? `الخطوة ${r.stage + 1} من 4` : `step ${r.stage + 1} of 4`}` : statusLabel(r.status, L)}</p>
              </Link>
            </li>
          ))}
        </ul>
        {asked.length > 0 && <p className="mt-4"><TextLink href="/requests/new">{tr('Post another request')}</TextLink></p>}

        {helps && (
          <>
            <h3 className="mt-14 text-2xl">{tr('You are working on')}</h3>
            {doing.length === 0 && <p className="mt-3 text-muted">{tr('No jobs right now.')} <TextLink href="/requests">{tr('Browse requests')}</TextLink></p>}
            <ul className="mt-3 border-t border-line">
              {doing.map((r) => (
                <li key={r.id}>
                  <Link href={`/account/work/${r.id}`} className={row}>
                    <div>
                      <Meta items={[`${L === 'ar' ? 'لـ' : 'For'} ${pn(L, r.client)}`, `${L === 'ar' ? 'الموعد' : 'Due'} ${due(r.due, L)}`, euro(r.budget)]} />
                      <p className="mt-1 font-display text-2xl text-forest">{title(r)}</p>
                    </div>
                    <p className="text-sm text-muted">{r.status === 'in_progress' ? tr(stages[r.stage]) : statusLabel(r.status, L)}</p>
                  </Link>
                </li>
              ))}
            </ul>
            {pendingOffers.length > 0 && (
              <>
                <h3 className="mt-14 text-2xl">{tr('Your offers waiting for an answer')}</h3>
                <ul className="mt-3 border-t border-line">
                  {pendingOffers.map((o) => (
                    <li key={o.id}>
                      <Link href={`/requests/${o.request.id}`} className={row}>
                        <div>
                          <Meta items={[`${L === 'ar' ? 'لـ' : 'For'} ${pn(L, o.request.client)}`, `${L === 'ar' ? 'عرضك' : 'You offered'} ${euro(o.price)}`]} />
                          <p className="mt-1 font-display text-2xl text-forest">{title(o.request)}</p>
                        </div>
                        <p className="text-sm text-muted">{tr('Waiting')}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
        {finished > 0 && <p className="mt-8 text-sm text-muted">{finished} {tr('finished jobs so far.')}</p>}
      </Section>

      <Section title={tr('Messages')} band>
        <div id="messages" className="scroll-mt-24" />
        {threads.length === 0 && <p className="text-muted">{tr('No messages yet. Conversations start from a request or an offer.')}</p>}
        <ul className="border-t border-line">
          {threads.map((t) => (
            <li key={`${t.requestId}-${t.with.id}`}>
              <Link href={t.href} className="flex items-center gap-4 border-b border-line py-5 transition hover:bg-mist sm:-mx-4 sm:px-4">
                <Avatar person={t.with} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{pn(L, t.with)} <span className="font-normal text-muted">{(L === 'ar' ? requestAr[t.requestId]?.title : undefined) ?? t.title}</span></p>
                  <p className={`truncate ${t.unread ? 'font-semibold text-ink' : 'text-muted'}`}>{t.lastIsMine ? `${L === 'ar' ? 'أنت' : 'You'}: ` : ''}{t.last}</p>
                </div>
                <span className="shrink-0 text-sm text-muted">{ago(t.at, L)}{t.unread ? <span className="ms-2 rounded-full bg-btn px-2 py-0.5 text-xs font-semibold text-paper">{t.unread}</span> : null}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={tr('Notifications')}>
        <div id="notifications" className="scroll-mt-24" />
        {notes.unread > 0 && <div className="mb-4"><MarkAllRead /></div>}
        {notes.notifications.length === 0 && <p className="text-muted">{tr('Nothing new.')}</p>}
        <ul className="border-t border-line">
          {notes.notifications.map((n) => (
            <li key={n.id}>
              <Link href={n.href} className="flex justify-between gap-6 border-b border-line py-4 hover:underline">
                <span className={n.read ? 'text-muted' : 'font-semibold text-ink'}>{!n.read && <span className="me-2 inline-block size-2 rounded-full bg-btn align-middle" aria-label={tr('new')} />}{notificationText(n, L)}</span>
                <span className="shrink-0 text-sm text-muted">{ago(n.createdAt, L)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={tr('Money and seeds')} band>
        <div id="money" className="scroll-mt-24" />
        <dl className="grid gap-8 sm:grid-cols-3">
          <div><dt className="text-muted">{tr('Held safely')}</dt><dd className="font-display text-5xl text-forest">{euro(wallet.held)}</dd></div>
          {helps && <div><dt className="text-muted">{tr('Earned this month')}</dt><dd className="font-display text-5xl text-forest">{euro(wallet.earnedThisMonth)}</dd>{wallet.comingIn > 0 && <p className="text-sm text-muted">{euro(wallet.comingIn)} {tr('on its way from jobs in progress')}</p>}</div>}
          <div>
            <dt className="text-muted">{L === 'ar' ? 'البذور' : 'Seeds'}{roots.streak > 0 && <>, {roots.streak} {tr('days in a row')}</>}</dt>
            <dd className="font-display text-5xl text-forest">{roots.seeds}</dd>
            <ol className="mt-2 flex gap-1.5" aria-label={tr('This week')}>
              {roots.week.map((d, i) => (
                <li key={d.day} title={d.day} className={`grid size-7 place-items-center rounded-full text-xs font-semibold ${d.done ? 'bg-forest text-paper' : 'border border-line text-muted'}`}>{days[(new Date(`${d.day}T12:00:00`).getDay() + 6) % 7] ?? i}</li>
              ))}
            </ol>
          </div>
        </dl>
        <p className="mt-6 text-sm text-muted">{tr('Payments are held from the moment you accept an offer and released when you approve the work. Helpers keep 90%.')}</p>
        {wallet.entries.length > 0 && (
          <ul className="mt-8 border-t border-line">
            {wallet.entries.map((e) => (
              <li key={e.requestId} className="flex justify-between gap-4 border-b border-line py-4">
                <span>
                  <Link href={`/account/work/${e.requestId}`} className="hover:underline">{(L === 'ar' ? requestAr[e.requestId]?.title : undefined) ?? e.title}</Link>{' '}
                  <span className="text-sm text-muted">
                    {e.kind === 'held' && tr('held')}
                    {e.kind === 'paid' && `${L === 'ar' ? 'دُفع إلى' : 'paid to'} ${pn(L, e.other)}`}
                    {e.kind === 'earned' && `${L === 'ar' ? 'من' : 'from'} ${pn(L, e.other)}`}
                    {e.kind === 'pending' && tr('in progress')}
                    {' · '}{ago(e.at, L)}
                  </span>
                </span>
                <span className={`font-semibold ${e.kind === 'pending' ? 'text-muted' : ''}`}>{e.amount > 0 ? '+' : '−'}{euro(Math.abs(e.amount))}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={tr('Settings')}>
        <div id="settings" className="scroll-mt-24" />
        <p className="mb-6 text-sm text-muted">{tr('Logged in as')} {me.email}</p>
        <AccountSettings me={me} />
        <div className="mt-16 flex justify-center"><Rings /></div>
      </Section>
    </main>
  )
}
