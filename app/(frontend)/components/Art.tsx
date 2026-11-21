// Pen-line drawings. One style: thin forest lines.
import { BrainTreeShapes } from './BrainTreeShapes'

export function TreeLine({ className = 'w-full max-w-md' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 68" fill="none" stroke="var(--color-forest)" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="A tree whose crown is a brain">
      <BrainTreeShapes ink="var(--color-forest)" crown="var(--color-moss)" />
      <path d="M10 64c14-2 30-2 44 0" stroke="var(--color-moss)" />
    </svg>
  )
}

// Tree rings, brain folds and a fingerprint are the same wavy line.
export function Rings({ className = 'h-6 w-full max-w-xs' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 320 24" fill="none" stroke="var(--color-moss)" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M0 12h104M216 12h104" />
      <ellipse cx="160" cy="12" rx="9" ry="9" />
      <ellipse cx="160" cy="12" rx="5" ry="5" />
      <circle cx="160" cy="12" r="1.5" fill="var(--color-moss)" />
    </svg>
  )
}

export function TreeRings({ rings, className = 'size-16' }: { rings: number; className?: string }) {
  const n = Math.max(1, Math.min(rings, 9))
  return (
    <svg className={className} viewBox="0 0 120 120" fill="none" role="img" aria-label={`${rings} tree rings`}>
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} cx={60 + (i % 2 ? 0.8 : -0.8)} cy="60" r={54 - (i * 50) / n} stroke={i === 0 ? 'var(--color-forest)' : 'var(--color-moss)'} strokeWidth="1.6" />
      ))}
      <circle cx="60" cy="60" r="2" fill="var(--color-forest)" />
    </svg>
  )
}

export function Sprout({ className = 'size-12' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" stroke="var(--color-forest)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M32 56V30M32 32c-12 0-18-7-18-16 11 0 18 6 18 16ZM32 38c0-10 7-16 18-16 0 9-6 16-18 16Z" />
    </svg>
  )
}
