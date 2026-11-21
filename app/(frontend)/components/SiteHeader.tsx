import Link from 'next/link'
import { getT } from '../i18n-server'
import { api, getViewer } from '../lib/api'
import { Avatar } from './Avatar'
import { LanguageSwitch } from './LanguageSwitch'
import { Logo } from './Logo'
import { MobileMenu } from './MobileMenu'

export async function SiteHeader() {
  const { locale, t, tr } = await getT()
  const viewer = await getViewer()
  const unread = viewer ? (await api<{ unread: number }>('/me/notifications').catch(() => ({ unread: 0 }))).unread : 0
  const groups = [
    { title: t.nav.market, items: [{ href: '/requests', label: t.nav.requests }, { href: '/people', label: t.nav.people }] },
    { title: t.nav.community, items: [{ href: '/journal/circles', label: t.footer.circles }, { href: '/journal', label: t.nav.journal }] },
  ]
  const feed = { href: '/news', label: t.nav.feed }
  const single = [{ href: '/practices', label: t.nav.practices }, { href: '/about', label: t.nav.about }]
  const account = viewer
    ? [{ href: '/account', label: unread ? `${t.nav.work} (${unread})` : t.nav.work }, { href: '/requests/new', label: t.nav.post }]
    : [{ href: '/login', label: t.nav.login }, { href: '/signup', label: tr('Join') }, { href: '/requests/new', label: t.nav.post }]
  const link = 'text-ink hover:text-forest hover:underline hover:decoration-moss hover:underline-offset-8'

  return (
    <header className="border-b border-line">
      <div className="wide-col mx-auto flex items-center gap-5 px-5 py-5 sm:px-8">
        <Logo compact tagline={t.tagline} />
        <nav aria-label="Main" className="ms-2 hidden items-center gap-6 whitespace-nowrap text-sm font-semibold xl:flex">
          {groups.map((g, gi) => (
            <div key={g.title} className="contents">
            {gi === 1 && <Link href={feed.href} className={link}>{feed.label}</Link>}
            <div className="group relative">
              <button type="button" aria-haspopup="true" className="flex items-center gap-1.5 text-ink hover:text-forest">
                {g.title}
                <svg className="size-3 transition group-hover:rotate-180 group-focus-within:rotate-180" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m2 4 4 4 4-4" /></svg>
              </button>
              <div className="invisible absolute start-0 top-full z-30 pt-3 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                <ul className="min-w-48 rounded-xl border border-line bg-paper p-2 shadow-lg">
                  {g.items.map((i) => <li key={i.href}><Link href={i.href} className="block rounded-md px-3 py-2 text-ink hover:bg-mist hover:text-forest">{i.label}</Link></li>)}
                </ul>
              </div>
            </div>
            </div>
          ))}
          {single.map((l) => <Link key={l.href} href={l.href} className={link}>{l.label}</Link>)}
        </nav>
        <div className="ms-auto hidden items-center gap-5 whitespace-nowrap text-sm font-semibold xl:flex">
          <LanguageSwitch locale={locale} label={t.lang} />
          {viewer ? (
            <Link href="/account" className="flex items-center gap-2 text-ink hover:underline">
              <Avatar person={viewer} size="sm" />
              {t.nav.work}
              {unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-btn px-1.5 text-xs text-paper" aria-label={`${unread} ${tr('new')}`}>{unread}</span>}
            </Link>
          ) : (
            <Link href="/login" className="text-ink hover:underline">{t.nav.login}</Link>
          )}
          <Link href="/requests/new" className="rounded-xl bg-btn px-5 py-2.5 text-paper transition hover:bg-btn-dark">{t.nav.post}</Link>
        </div>
        <MobileMenu groups={[...groups, { title: '', items: [feed, ...single, ...account] }]} menu={t.nav.menu} close={t.nav.close}>
          <LanguageSwitch locale={locale} label={t.lang} />
        </MobileMenu>
      </div>
    </header>
  )
}
