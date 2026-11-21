'use client'

import { useState } from 'react'
import { newsTopics } from '../data'
import { ago } from '../lib/format'
import type { NewsItem } from '../lib/types'
import type { SceneKind } from './Picture'
import { Avatar } from './Avatar'
import { Scene } from './Picture'
import { Label, Meta } from './ui'
import { dict, makeTr, newsAr, pn, type Locale } from '../i18n'

export function NewsFeed({ items, locale = 'en' }: { items: NewsItem[]; locale?: Locale }) {
  const [topic, setTopic] = useState<(typeof newsTopics)[number]>('All')
  const t = dict[locale].news
  const tr = makeTr(locale)
  const x = (n: NewsItem) => (locale === 'ar' ? newsAr[n.id] : undefined)
  const who = (n: NewsItem) => (n.person ? pn(locale, n.person) : tr(n.source))
  const shown = items.filter((n) => topic === 'All' || n.topic === topic)
  const [lead, ...rest] = shown

  return (
    <>
      <div role="tablist" aria-label="Topics" className="mb-10 flex flex-wrap gap-2">
        {newsTopics.map((tp) => (
          <button
            key={tp}
            type="button"
            role="tab"
            aria-selected={topic === tp}
            onClick={() => setTopic(tp)}
            className={`h-10 rounded-full border px-5 text-sm font-semibold transition ${topic === tp ? 'border-forest bg-forest text-paper' : 'border-line text-forest hover:bg-mist'}`}
          >
            {t.topics[tp]}
          </button>
        ))}
      </div>

      {lead && (
        <article className="grid gap-6 border-b border-line pb-12 md:grid-cols-[1.3fr_1fr] md:items-center md:gap-10">
          <div className="h-64 overflow-hidden rounded-md md:h-80"><Scene kind={lead.scene as SceneKind} /></div>
          <div>
            <Meta items={[t.topics[lead.topic], ago(lead.createdAt, locale)]} />
            <h2 className="mt-3 text-4xl sm:text-5xl">{x(lead)?.title ?? lead.title}</h2>
            <p className="mt-4 text-lg text-muted">{x(lead)?.summary ?? lead.summary}</p>
            <p className="mt-4 flex items-center gap-2 text-sm text-muted">
              {lead.person && <Avatar person={lead.person} size="sm" />}
              {who(lead)}
            </p>
          </div>
        </article>
      )}

      <ul className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((n) => (
          <li key={n.id}>
            <article>
              <div className="h-44 overflow-hidden rounded-md"><Scene kind={n.scene as SceneKind} /></div>
              <div className="mt-4"><Meta items={[t.topics[n.topic], ago(n.createdAt, locale)]} /></div>
              <h3 className="mt-2 text-2xl">{x(n)?.title ?? n.title}</h3>
              <p className="mt-2 line-clamp-3 text-sm text-muted">{x(n)?.summary ?? n.summary}</p>
              <p className="mt-3 flex items-center gap-2 text-sm text-muted">
                {n.person && <Avatar person={n.person} size="sm" />}
                {who(n)}
              </p>
            </article>
          </li>
        ))}
      </ul>

      {shown.length === 0 && <p className="py-16 text-center text-lg text-muted">{t.empty}</p>}
    </>
  )
}
