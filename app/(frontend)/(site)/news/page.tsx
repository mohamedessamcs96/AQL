import type { Metadata } from 'next'
import { NewsHub } from '../../components/NewsHub'
import { PageHeader } from '../../components/ui'
import { getT } from '../../i18n-server'
import { api, getViewer } from '../../lib/api'
import type { Circle, NewsItem, Post } from '../../lib/types'

export const metadata: Metadata = { title: 'News' }

export default async function News() {
  const { locale, t } = await getT()
  const [{ news }, feed, viewer, { circles }] = await Promise.all([
    api<{ news: NewsItem[] }>('/news'),
    api<{ posts: Post[]; counts: Record<string, number>; next: string | null }>('/posts'),
    getViewer(),
    api<{ circles: Circle[] }>('/circles'),
  ])
  // People can share a post in the circles they belong to.
  const mine = circles.filter((c) => c.joined).map((c) => ({ id: c.id, name: c.name }))
  return (
    <main className="wide-col mx-auto px-5 pb-16 sm:px-8">
      <PageHeader eyebrow={t.news.eyebrow} title={t.news.title}>{t.news.lead}</PageHeader>
      <NewsHub items={news} locale={locale} feed={feed} viewer={viewer} circles={mine} />
    </main>
  )
}
