import type { Metadata } from 'next'
import { MarketFilters } from '../../components/MarketFilters'
import { PageHeader, TextLink } from '../../components/ui'
import { getT } from '../../i18n-server'
import { api } from '../../lib/api'
import type { RequestItem } from '../../lib/types'

export const metadata: Metadata = { title: 'Requests' }

export default async function Requests() {
  const { locale, t } = await getT()
  // The market shows what is open right now.
  const { requests } = await api<{ requests: RequestItem[] }>('/requests?limit=100')
  return (
    <main className="wide-col mx-auto px-5 pb-16 sm:px-8">
      <PageHeader eyebrow={t.req.eyebrow} title={t.req.title}>
        {t.req.lead} <TextLink href="/requests/new">{t.req.own}</TextLink>
      </PageHeader>
      <MarketFilters items={requests} locale={locale} />
    </main>
  )
}
