import { BrainTreeShapes } from './BrainTreeShapes'

// Plain SVG attributes only: shared with the generated icons.
export function BrandGlyph({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {BrainTreeShapes({ ink: "#ffffff" })}
    </svg>
  )
}

export function BrandMark({ className = 'size-10' }: { className?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-md bg-forest ${className}`}>
      <BrandGlyph size={28} />
    </span>
  )
}
