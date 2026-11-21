import type { Metadata } from 'next'
import Link from 'next/link'
import { Scene, practiceScene } from '../../components/Picture'
import { Label, Meta, PageHeader } from '../../components/ui'
import { getT } from '../../i18n-server'
import { api } from '../../lib/api'
import type { Practice } from '../../lib/types'

export const metadata: Metadata = { title: 'Practices' }

const cats = ['Mind', 'Body', 'Nature & people'] as const

export default async function Practices() {
  const { tr } = await getT()
  const { practices } = await api<{ practices: Practice[] }>('/practices')
  return (
    <main className="wide-col mx-auto px-5 pb-16 sm:px-8">
      <PageHeader eyebrow={tr('Practices')} title={tr('How people kept their minds before screens')}>{tr('Read, write, walk, remember, call a friend. Small things for your head and your health.')}</PageHeader>
      {cats.map((c) => (
        <section key={c} className="pb-12">
          <h2 className="mb-2 text-3xl">{tr(c)}</h2>
          <ul className="border-t border-line">
            {practices.filter((p) => p.category === c).map((p) => (
              <li key={p.slug}>
                <Link href={`/practices/${p.slug}`} className="grid gap-1 border-b border-line py-5 transition hover:bg-mist sm:-mx-4 sm:grid-cols-[7rem_1fr_auto] sm:items-center sm:gap-6 sm:px-4">
                  <span className="block h-20 w-full overflow-hidden rounded-md sm:w-28"><Scene kind={practiceScene[p.icon]} /></span>
                  <div>
                    <h3 className="text-2xl">{tr(p.title)}</h3>
                    <p className="text-muted">{tr(p.why)}</p>
                  </div>
                  <Meta items={[`${p.minutes} ${tr('min')}`, `${p.seeds} ${tr('seeds')}`]} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
