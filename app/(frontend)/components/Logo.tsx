import Image from 'next/image'
import Link from 'next/link'

export function LogoMark({ inverse = false, className = 'h-10 w-auto' }: { inverse?: boolean; className?: string }) {
  return (
    <Image src="/brand/concepts/03-two-minds.svg" alt="" width={64} height={64}
      className={`${className} ${inverse ? 'brightness-0 invert' : ''}`} />
  )
}

export function Logo({ href = '/', inverse = false, compact = false, tagline = 'Powered by human intelligence' }: { href?: string; inverse?: boolean; compact?: boolean; tagline?: string }) {
  return (
    <Link href={href} aria-label="Human Intelligence" title={tagline}
      className={`inline-flex shrink-0 flex-col items-center ${inverse ? 'text-paper' : 'text-forest'}`}>
      <LogoMark inverse={inverse} className={compact ? 'size-12' : 'size-16'} />
      <span aria-hidden="true" className={`mt-1 whitespace-nowrap font-display font-semibold leading-none tracking-[0.02em] ${compact ? 'text-base' : 'text-xl'}`}>Human Intelligence</span>
      {!compact && <span className="mt-2 text-xs font-medium" lang="ar" dir="rtl">بذكاء بشري حقيقي</span>}
    </Link>
  )
}
