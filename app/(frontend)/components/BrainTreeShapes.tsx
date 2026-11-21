// One drawing, used by the logo, the favicon and the big hero tree.
// The crown is a brain (two hemispheres, a fissure, folds); the trunk is the
// brain stem; the roots end in nodes like neurons. Plain SVG only: it is
// also rendered by the icon generator.
export function BrainTreeShapes({ ink, crown }: { ink: string; crown?: string }) {
  return (
    <>
      <path
        d="M32 6c-3-3-9-3-12 1-5 0-9 4-8 9-3 3-3 8 1 11 0 5 5 8 9 7 2 2 5 2 7 0 2 2 5 2 7 0 4 1 9-2 9-7 4-3 4-8 1-11 1-5-3-9-8-9-3-4-9-4-12-1Z"
        fill={crown ?? 'none'}
      />
      {/* fissure between the hemispheres */}
      <path d="M32 7v30" />
      {/* folds: curved like gyri, branching out from the fissure like limbs */}
      <path d="M32 14c-5 0-9 3-10 7M32 23c-4 0-8 2-9 6M32 32c-3 0-6 1-7 4M22 21c-3 0-5 2-5 5" />
      <path d="M32 14c5 0 9 3 10 7M32 23c4 0 8 2 9 6M32 32c3 0 6 1 7 4M42 21c3 0 5 2 5 5" />
      {/* trunk and roots */}
      <path d="M32 38v13M32 51c-4 1-7 3-9 6M32 51c4 1 7 3 9 6M32 51v9" />
      <circle cx="23" cy="57" r="1.8" fill={ink} />
      <circle cx="41" cy="57" r="1.8" fill={ink} />
      <circle cx="32" cy="60.5" r="1.8" fill={ink} />
    </>
  )
}
