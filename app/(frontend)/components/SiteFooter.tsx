import Link from 'next/link'
import { Rings } from './Art'
import { getT } from '../i18n-server'
import { getViewer } from '../lib/api'
import { Logo } from './Logo'

export async function SiteFooter() {
  const { t } = await getT()
  const viewer = await getViewer()
  const f = t.footer
  const cols = [
    { title: f.ask, links: [[t.nav.requests, '/requests'], [t.nav.people, '/people'], [t.nav.post, '/requests/new']] },
    { title: f.grow, links: [[t.nav.practices, '/practices'], [t.nav.news, '/news'], [t.nav.journal, '/journal'], [f.circles, '/journal/circles']] },
    { title: f.know, links: [[t.nav.about, '/about'], [f.how, '/how-it-works'], [f.promise, '/human-promise'], [f.fees, '/fees']] },
    { title: f.you, links: viewer ? [[t.nav.work, '/account'], [t.nav.post, '/requests/new']] : [[t.nav.work, '/account'], [t.nav.login, '/login'], [f.join, '/signup']] },
  ]
  return (
    <footer className="mt-24 bg-forest text-moss">
      <div className="wide-col mx-auto px-5 py-16 sm:px-8">
        <div className="grid gap-12 md:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Logo inverse tagline={t.tagline} />
            <p className="mt-5 max-w-xs text-sm text-moss/80">{f.blurb}</p>
          </div>
          {cols.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <p className="text-sm font-semibold text-paper">{c.title}</p>
              <ul className="mt-4 space-y-2 text-sm">
                {c.links.map(([label, href]) => <li key={href}><Link href={href} className="text-paper hover:underline">{label}</Link></li>)}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-moss/20 pt-6 text-xs text-moss/70">
          <Rings className="h-5 w-40 opacity-60" />
          <p>© Human Intelligence · {f.made} · hello@humanintelligence.example</p>
        </div>
      </div>
    </footer>
  )
}
