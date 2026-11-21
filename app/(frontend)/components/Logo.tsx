import Link from 'next/link'
import { BrainTreeShapes } from './BrainTreeShapes'

// A tree whose crown is a brain. Shared drawing lives in BrainTreeShapes.
export function BrainTree({ size = 32, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <BrainTreeShapes ink={color} crown="var(--color-moss)" />
    </svg>
  )
}

// The brand mark (two profiles), from the brand kit.
export function LogoMark({ inverse = false, className = 'h-10 w-auto' }: { inverse?: boolean; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={inverse ? '/brand/logo-mark-white.png' : '/brand/logo-mark.png'} alt="" width={259} height={160} className={className} />
}

// The lockup: the mark, the name AQL (عقل, "mind" in Arabic) and the Arabic tagline,
// laid out like the brand kit's full logo.
export function Logo({ href = '/', inverse = false, compact = false, tagline = 'Powered by human intelligence' }: { href?: string; inverse?: boolean; compact?: boolean; tagline?: string }) {
  const ink = inverse ? 'text-paper' : 'text-forest'
  const rule = inverse ? 'bg-paper/60' : 'bg-forest/50'
  return (
    <Link href={href} className={`inline-flex shrink-0 items-center gap-2.5 ${ink}`} aria-label={`AQL, ${tagline}`}>
      <LogoMark inverse={inverse} className={compact ? 'h-10 w-auto' : 'h-11 w-auto'} />
      <span className="flex flex-col items-center leading-none" aria-hidden="true">
        <span className={`font-display font-semibold tracking-[0.08em] ${compact ? 'text-[1.9rem]' : 'text-[2.1rem]'}`}>AQL</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[0.6rem] font-semibold" lang="ar" dir="rtl">
          <span className={`h-px w-3 ${rule}`} />
          بذكاء بشري حقيقي
          <span className={`h-px w-3 ${rule}`} />
        </span>
      </span>
    </Link>
  )
}
