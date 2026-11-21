import type { Metadata } from 'next'
import Link from 'next/link'
import { Label, PageHeader } from '../../../components/ui'
import { getT } from '../../../i18n-server'
import { api } from '../../../lib/api'
import type { Circle } from '../../../lib/types'

export const metadata: Metadata = { title: 'Circles' }

export default async function Circles() {
  const { tr } = await getT()
  const { circles } = await api<{ circles: Circle[] }>('/circles')
  return (
    <main className="wide-col mx-auto px-5 pb-16 sm:px-8">
      <PageHeader eyebrow={tr('Circles')} title={tr('People who do things together')}>{tr('Readers, walkers, letter writers and gardeners.')}</PageHeader>
      <ul className="border-t border-line">
        {circles.map((c) => (
          <li key={c.id}>
            <Link href={`/journal/circles/${c.id}`} className="grid gap-1 border-b border-line py-6 transition hover:bg-mist sm:-mx-4 sm:grid-cols-[1fr_auto] sm:items-baseline sm:px-4">
              <div>
                <Label>{tr(c.focus)}</Label>
                <h2 className="mt-1 text-3xl">{tr(c.name)}</h2>
                <p className="text-muted">{tr(c.blurb)}</p>
              </div>
              <p className="text-sm text-muted">{c.members} {tr('members')}{c.joined && <span className="ms-3 font-semibold text-forest">{tr('You’re in')}</span>}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
