import type { Access, CollectionConfig } from 'payload'

const isSignedIn: Access = ({ req }) => Boolean(req.user)
const isPayloadAdmin: Access = ({ req }) => req.user?.collection === 'admins'

const ownRecord = (ownerField: string): Access => ({ req }) => {
  if (!req.user) return false
  if (req.user.collection === 'admins') return true
  if (req.user.collection !== 'users') return false
  return { [ownerField]: { equals: req.user.id } }
}

export const Practices: CollectionConfig = {
  slug: 'practices',
  admin: { group: 'Roots', useAsTitle: 'title' },
  access: {
    create: isPayloadAdmin,
    delete: isPayloadAdmin,
    read: () => true,
    update: isPayloadAdmin,
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true },
    {
      name: 'category',
      type: 'select',
      required: true,
      options: [
        { label: 'Mind', value: 'mind' },
        { label: 'Body', value: 'body' },
        { label: 'Nature & people', value: 'nature' },
      ],
    },
    { name: 'why', type: 'textarea', required: true },
    { name: 'howTo', type: 'textarea', required: true },
    { name: 'minutes', type: 'number', min: 1, defaultValue: 15 },
    { name: 'seeds', type: 'number', min: 1, defaultValue: 10 },
    { name: 'illustration', type: 'upload', relationTo: 'media' },
  ],
}

export const RootsLogs: CollectionConfig = {
  slug: 'roots-logs',
  admin: { group: 'Roots', useAsTitle: 'note' },
  access: {
    create: isSignedIn,
    delete: ownRecord('user'),
    read: ownRecord('user'),
    update: ownRecord('user'),
  },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', required: true },
    { name: 'practice', type: 'relationship', relationTo: 'practices', required: true },
    { name: 'minutes', type: 'number', min: 1, required: true },
    { name: 'note', type: 'textarea' },
    { name: 'photo', type: 'upload', relationTo: 'media' },
    { name: 'seedsEarned', type: 'number', min: 0, defaultValue: 0 },
    { name: 'recordedAt', type: 'date', required: true },
  ],
}
