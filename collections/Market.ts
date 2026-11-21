import type { Access, CollectionConfig } from 'payload'

const isSignedIn: Access = ({ req }) => Boolean(req.user)

const isStaff = (role: unknown) => role === 'admin' || role === 'reviewer'

const ownRecord = (ownerField: string): Access => ({ req }) => {
  if (!req.user) return false
  if (req.user.collection === 'admins') return true
  if (req.user.collection !== 'users') return false
  if (isStaff(req.user.role)) return true
  return { [ownerField]: { equals: req.user.id } }
}

export const Proposals: CollectionConfig = {
  slug: 'proposals',
  admin: { group: 'Market', useAsTitle: 'coverNote' },
  access: {
    create: isSignedIn,
    delete: ownRecord('brain'),
    read: isSignedIn,
    update: ownRecord('brain'),
  },
  fields: [
    { name: 'request', type: 'relationship', relationTo: 'requests', required: true },
    { name: 'brain', type: 'relationship', relationTo: 'users', required: true },
    { name: 'coverNote', type: 'textarea', required: true },
    { name: 'price', type: 'number', min: 0, required: true },
    { name: 'days', type: 'number', min: 1, required: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'sent',
      options: [
        { label: 'Sent', value: 'sent' },
        { label: 'Accepted', value: 'accepted' },
        { label: 'Declined', value: 'declined' },
        { label: 'Withdrawn', value: 'withdrawn' },
      ],
    },
  ],
}

export const Reviews: CollectionConfig = {
  slug: 'reviews',
  admin: { group: 'Market', useAsTitle: 'text' },
  access: {
    create: isSignedIn,
    delete: ownRecord('author'),
    read: () => true,
    update: ownRecord('author'),
  },
  fields: [
    { name: 'request', type: 'relationship', relationTo: 'requests', required: true },
    { name: 'author', type: 'relationship', relationTo: 'users', required: true },
    { name: 'about', type: 'relationship', relationTo: 'users', required: true },
    { name: 'stars', type: 'number', min: 1, max: 5, required: true },
    { name: 'text', type: 'textarea' },
    {
      name: 'wasItHuman',
      type: 'checkbox',
      defaultValue: true,
      label: 'This felt human',
    },
  ],
}
