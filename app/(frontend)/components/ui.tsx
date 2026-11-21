import Link from 'next/link'
import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export function PageHeader({ eyebrow, title, children, action }: { eyebrow?: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <header className="pb-10 pt-16 sm:pt-24">
      <h1 className="max-w-3xl text-5xl sm:text-6xl">{title}</h1>
      {children && <p className="mt-5 max-w-xl text-lg text-muted">{children}</p>}
      {action && <div className="mt-7">{action}</div>}
    </header>
  )
}

export function Section({ title, children, href, hrefLabel, band = false }: { title?: string; children: ReactNode; href?: string; hrefLabel?: string; band?: boolean }) {
  return (
    <section className={band ? 'border-y border-line bg-paper' : ''}>
      <div className="wide-col mx-auto px-5 py-16 sm:px-8 sm:py-24">
        {title && (
          <div className="mb-8 flex items-baseline justify-between gap-4">
            <h2 className="text-3xl sm:text-4xl">{title}</h2>
            {href && <Link href={href} className="text-sm font-semibold text-forest underline-offset-4 hover:underline">{hrefLabel ?? 'See all'}</Link>}
          </div>
        )}
        {children}
      </div>
    </section>
  )
}

// A flat block with a thin line around it. Used sparingly.
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-md border border-line p-6 ${className}`}>{children}</div>
}

export function Label({ children }: { children: ReactNode }) {
  return <span className="text-sm text-muted">{children}</span>
}

// Small facts shown side by side, spaced apart instead of joined with dots.
export function Meta({ items, className = '' }: { items: ReactNode[]; className?: string }) {
  return (
    <span className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted ${className}`}>
      {items.filter((x) => x !== null && x !== undefined && x !== '').map((x, i) => (
        <span key={i} className={i === 0 ? 'font-medium text-ink' : ''}>{x}</span>
      ))}
    </span>
  )
}

// Kept for older call sites: now a quiet small-caps label.
export function Chip({ children }: { children: ReactNode; tone?: 'mint' | 'line' | 'leaf' }) {
  return <Label>{children}</Label>
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="font-semibold text-forest underline underline-offset-4 decoration-moss hover:decoration-forest">{children}</Link>
}

// Variants: primary is the one filled button on a page. The rest are text links.
export function ButtonLink({ href, children, variant = 'primary', icon }: { href: string; children: ReactNode; variant?: 'primary' | 'soft' | 'ghost'; icon?: IconName }) {
  if (variant !== 'primary') return <TextLink href={href}>{children}</TextLink>
  return (
    <Link href={href} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-btn px-7 text-sm font-semibold text-paper transition hover:bg-btn-dark">
      {icon && <Icon name={icon} className="size-4" />}
      {children}
    </Link>
  )
}

export function Stars({ value }: { value: number }) {
  return <span className="text-sm font-semibold text-ink">{value.toFixed(1)} <span className="font-normal text-muted">/ 5</span></span>
}

export function VerifiedHuman({ jobs, ar = false }: { jobs: number; ar?: boolean }) {
  return <span className="text-xs font-semibold text-accent">{ar ? `إنسان موثَّق · ${jobs} عملًا` : `Verified human · ${jobs} jobs`}</span>
}

export function SectionTitle({ children, href, hrefLabel }: { children: ReactNode; href?: string; hrefLabel?: string }) {
  return (
    <div className="mb-4 flex items-baseline justify-between">
      <h2 className="text-2xl sm:text-3xl">{children}</h2>
      {href && <Link href={href} className="text-sm font-semibold text-forest hover:underline">{hrefLabel ?? 'See all'}</Link>}
    </div>
  )
}

// "Made by" credit, like a book's colophon.
export function MadeBy({ name, hours, pages, place, ar = false }: { name: string; hours?: number; pages?: number; place?: string; ar?: boolean }) {
  const bits = [hours ? (ar ? `${hours} ساعات من التفكير` : `${hours} hours of thinking`) : null, pages ? (ar ? `${pages} صفحات بخط اليد` : `${pages} handwritten pages`) : null, place ?? null].filter(Boolean)
  return (
    <Meta items={[ar ? `بقلم ${name}` : `Made by ${name}`, ...bits]} />
  )
}

export function ProcessStrip({ steps = ['Notes', 'Draft', 'Final'] }: { steps?: string[] }) {
  return (
    <ol className="flex items-center gap-2" aria-label="How it was made">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          <span className="grid h-14 w-11 place-items-end rounded-sm border border-line bg-mist p-1 text-[0.6rem] font-medium text-muted">{s}</span>
          {i < steps.length - 1 && <span className="text-moss" aria-hidden="true">→</span>}
        </li>
      ))}
    </ol>
  )
}
