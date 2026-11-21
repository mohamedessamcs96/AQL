import type { Access, CollectionConfig } from 'payload'

const isSignedIn: Access = ({ req }) => Boolean(req.user)
const isPayloadAdmin: Access = ({ req }) => req.user?.collection === 'admins'

const ownRecord = (ownerField: string): Access => ({ req }) => {
  if (!req.user) return false
  if (req.user.collection === 'admins') return true
  if (req.user.collection !== 'users') return false
  return { [ownerField]: { equals: req.user.id } }
}

export const Comments: CollectionConfig = {
  slug: 'comments',
  admin: { group: 'Community', useAsTitle: 'body' },
  access: {
    create: isSignedIn,
    delete: ownRecord('author'),
    read: () => true,
    update: ownRecord('author'),
  },
  fields: [
    { name: 'post', type: 'relationship', relationTo: 'feed-posts', required: true },
    { name: 'author', type: 'relationship', relationTo: 'users', required: true },
    { name: 'body', type: 'textarea', required: true },
  ],
}

export const Articles: CollectionConfig = {
  slug: 'articles',
  admin: { group: 'Community', useAsTitle: 'title' },
  access: {
    create: isPayloadAdmin,
    delete: isPayloadAdmin,
    read: () => true,
    update: isPayloadAdmin,
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true },
    { name: 'summary', type: 'textarea', required: true },
    { name: 'body', type: 'richText' },
    { name: 'cover', type: 'upload', relationTo: 'media' },
    {
      name: 'kind',
      type: 'select',
      defaultValue: 'field-note',
      options: [
        { label: 'Field note', value: 'field-note' },
        { label: 'Platform news', value: 'news' },
      ],
    },
    { name: 'publishedAt', type: 'date' },
  ],
}
