'use client'

import { useState } from 'react'
import type { NewsItem, Person, Post } from '../lib/types'
import type { Locale } from '../i18n'
import { CommunityFeed } from './CommunityFeed'
import { useTr } from './LocaleProvider'
import { NewsFeed } from './NewsFeed'

export function NewsHub({ items, locale, feed, viewer, circles }: { items: NewsItem[]; locale: Locale; feed: { posts: Post[]; counts: Record<string, number>; next: string | null }; viewer: Person | null; circles: { id: string; name: string }[] }) {
  const tr = useTr()
  const [tab, setTab] = useState<'feed' | 'updates'>('feed')
  const tabs = [['feed', tr('Community feed')], ['updates', tr('Updates')]] as const

  return (
    <>
      <div role="tablist" className="mb-10 flex gap-8 border-b border-line">
        {tabs.map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`-mb-px border-b-2 pb-3 text-lg font-semibold transition ${tab === k ? 'border-forest text-forest' : 'border-transparent text-muted hover:text-forest'}`}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'feed' ? <CommunityFeed initial={feed} viewer={viewer} circles={circles} /> : <NewsFeed items={items} locale={locale} />}
    </>
  )
}
