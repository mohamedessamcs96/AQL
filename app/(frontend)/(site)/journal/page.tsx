import type { Metadata } from 'next'
import Link from 'next/link'
import { PostCard } from '../../components/PostCard'
import { Scene, type SceneKind } from '../../components/Picture'
import { Meta, PageHeader, Section, TextLink } from '../../components/ui'
import { getT } from '../../i18n-server'
import { api, getViewer } from '../../lib/api'
import type { Article, Circle, Post } from '../../lib/types'

export const metadata: Metadata = { title: 'Journal' }

export default async function Journal() {
  const { tr } = await getT()
  const [{ articles }, { posts }, { circles }, viewer] = await Promise.all([
    api<{ articles: Article[] }>('/articles'),
    api<{ posts: Post[] }>('/posts?limit=4'),
    api<{ circles: Circle[] }>('/circles'),
    getViewer(),
  ])
  return (
    <main>
      <div className="wide-col mx-auto px-5 sm:px-8">
        <PageHeader eyebrow={tr('Journal')} title={tr('What people are making, reading and noticing')}>
          {tr('Short pieces from us, and notes from the people on Human Intelligence.')} <TextLink href="/journal/circles">{tr('Find a circle')}</TextLink>
        </PageHeader>
      </div>

      <Section title={tr('Field notes')}>
        <ul className="grid gap-12 md:grid-cols-2">
          {articles.map((a) => (
            <li key={a.slug} className="border-t border-line pt-6">
              <div className="mb-4 h-48 overflow-hidden rounded-md"><Scene kind={a.scene as SceneKind} /></div>
              <Meta items={[tr(a.kind), `${a.minutes} ${tr('min')}`]} />
              <h3 className="mt-2 text-3xl">{tr(a.title)}</h3>
              <p className="mt-2 text-muted">{tr(a.summary)}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={tr('From the community')} href="/news" hrefLabel={tr('Open the feed')} band>
        <div className="prose-col space-y-4">{posts.map((p) => <PostCard key={p.id} p={p} viewerId={viewer?.id} />)}</div>
        <p className="mt-10 text-muted">{tr('Circles right now:')} {circles.slice(0, 3).map((c, i) => <span key={c.id}>{i > 0 && ', '}<Link href={`/journal/circles/${c.id}`} className="font-semibold text-forest underline">{tr(c.name)}</Link></span>)}.</p>
      </Section>
    </main>
  )
}
