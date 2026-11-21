'use client'

import { useMemo, useState } from 'react'
import { deliveryFormats, requestTypes } from '../data'
import type { RequestItem } from '../lib/types'
import { dict, tFormat, tType, type Locale } from '../i18n'
import { RequestCard } from './RequestCard'

const select = 'h-11 rounded-md border border-line bg-paper px-3 text-sm outline-none focus:border-forest'

export function MarketFilters({ items, locale = 'en' }: { items: RequestItem[]; locale?: Locale }) {
  const t = dict[locale].req
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [format, setFormat] = useState('')
  const [max, setMax] = useState('')

  const shown = useMemo(
    () =>
      items.filter(
        (r) =>
          (!q || `${r.title} ${r.brief}`.toLowerCase().includes(q.toLowerCase())) &&
          (!type || r.type === type) &&
          (!format || r.format === format) &&
          (!max || r.budget <= Number(max)),
      ),
    [items, q, type, format, max],
  )

  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2" role="search">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.search} className={`${select} min-w-52 flex-1`} />
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Type" className={select}>
          <option value="">{t.anyType}</option>
          {requestTypes.map((x) => <option key={x.value} value={x.label}>{tType(locale, x.label)}</option>)}
        </select>
        <select value={format} onChange={(e) => setFormat(e.target.value)} aria-label="Delivery format" className={select}>
          <option value="">{t.anyFormat}</option>
          {deliveryFormats.map((f) => <option key={f} value={f}>{tFormat(locale, f)}</option>)}
        </select>
        <select value={max} onChange={(e) => setMax(e.target.value)} aria-label="Budget" className={select}>
          <option value="">{t.anyBudget}</option>
          <option value="50">{t.upTo} €50</option>
          <option value="100">{t.upTo} €100</option>
          <option value="200">{t.upTo} €200</option>
        </select>
      </div>
      <p className="mb-3 text-sm text-muted" aria-live="polite">{shown.length} {t.count}</p>
      <div className="border-t border-line">
        {shown.map((r) => <RequestCard key={r.id} r={r} locale={locale} />)}
      </div>
      {shown.length === 0 && <p className="py-16 text-center text-lg text-muted">{t.none}</p>}
    </>
  )
}
