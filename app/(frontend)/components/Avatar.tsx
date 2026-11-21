'use client'

import { pn } from '../i18n'
import { initials } from '../lib/format'
import type { Person } from '../lib/types'
import { useLocale } from './LocaleProvider'

const sizes = {
  sm: 'size-8 text-[0.65rem]',
  md: 'size-10 text-xs',
  lg: 'size-14 text-base',
  xl: 'size-24 text-2xl',
}

type Who = Pick<Person, 'id' | 'name'> & { avatarUrl?: string | null }

// A real photo in black and white, or the person's initials when they have none.
export function Avatar({ person, size = 'md', ring = false }: { person: Who; size?: keyof typeof sizes; ring?: boolean }) {
  const name = pn(useLocale(), person)
  return (
    <span
      title={name}
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-moss font-semibold text-forest ${sizes[size]} ${ring ? 'ring-[3px] ring-paper' : ''}`}
    >
      {person.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={person.avatarUrl} alt="" loading="lazy" className="size-full object-cover grayscale" />
      ) : (
        <span aria-hidden="true">{initials(person.name)}</span>
      )}
      <span className="sr-only">{name}</span>
    </span>
  )
}

export function AvatarStack({ people, size = 'sm', extra }: { people: Who[]; size?: keyof typeof sizes; extra?: string }) {
  return (
    <div className="flex -space-x-2">
      {people.map((person) => (
        <Avatar key={person.id} person={person} size={size} ring />
      ))}
      {extra && (
        <span className={`grid place-items-center rounded-full bg-card font-bold text-muted ring-[3px] ring-paper ${sizes[size]}`}>{extra}</span>
      )}
    </div>
  )
}
