/* eslint-disable @next/next/no-img-element */
// Real photographs only: faces of the people, and photos for each kind of work.
// Files live in public/images (people/, scenes/, made/).

const known = new Set(['maya', 'idris', 'sofia', 'ari', 'june', 'yusuf', 'nora'])

export function Face({ id, className = 'size-full' }: { id: string; className?: string }) {
  if (!known.has(id)) return <span className={`block bg-moss ${className}`} aria-hidden="true" />
  return <img src={`/images/people/${id}.jpg`} alt="" loading="lazy" className={`${className} object-cover grayscale`} />
}

export type SceneKind = 'book' | 'route' | 'search' | 'letter' | 'numbers' | 'signpost' | 'chat' | 'bulb' | 'pencil' | 'tree' | 'walk' | 'leaf' | 'brain'

export function Scene({ kind, className = 'size-full' }: { kind: SceneKind; className?: string }) {
  return <img src={`/images/scenes/${kind}.jpg`} alt="" loading="lazy" className={`${className} bg-mist object-cover`} />
}

// Which picture belongs to which kind of request.
const byType: Record<string, SceneKind> = {
  'Ideas & strategy': 'bulb',
  'A plan': 'route',
  'Book summary': 'book',
  Research: 'search',
  'Feedback & critique': 'pencil',
  'Letters & speeches': 'letter',
  Tutoring: 'numbers',
  'Decision help': 'signpost',
  'Talk it through': 'chat',
}

export function sceneForType(type: string): SceneKind {
  return byType[type] ?? 'bulb'
}

export function TaskPicture({ type, className = 'h-24 w-32' }: { type: string; className?: string }) {
  return (
    <span className={`block shrink-0 overflow-hidden rounded-md ${className}`}>
      <Scene kind={sceneForType(type)} />
    </span>
  )
}

export const practiceScene: Record<'book' | 'pen' | 'shoe' | 'tree' | 'chat' | 'puzzle' | 'letter' | 'plant' | 'moon', SceneKind> = {
  book: 'book', pen: 'pencil', shoe: 'walk', tree: 'tree', chat: 'chat', puzzle: 'numbers', letter: 'letter', plant: 'leaf', moon: 'leaf',
}
