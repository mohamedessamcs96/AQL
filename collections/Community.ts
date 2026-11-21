import type { Access, CollectionConfig, Where } from 'payload'

const isSignedIn: Access = ({ req }) => Boolean(req.user)

const ownRecord = (ownerField: string): Access => ({ req }) => {
  if (!req.user) return false
  if (req.user.collection === 'admins') return true
  if (req.user.collection !== 'users') return false
  return { [ownerField]: { equals: req.user.id } }
}

export const Groups: CollectionConfig = {
  slug: 'groups',
  labels: { singular: 'Circle', plural: 'Circles' },
  admin: { group: 'Community', useAsTitle: 'name' },
  access: {
    create: isSignedIn,
    delete: ownRecord('manager'),
    read: isSignedIn,
    update: ownRecord('manager'),
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'description', type: 'textarea', required: true },
    { name: 'manager', type: 'relationship', relationTo: 'users', required: true },
    { name: 'members', type: 'relationship', relationTo: 'users', hasMany: true },
    {
      name: 'focus',
      type: 'select',
      hasMany: true,
      options: [
        { label: 'Book summaries', value: 'books' },
        { label: 'Ideas', value: 'ideas' },
        { label: 'Planning', value: 'planning' },
        { label: 'Walking & running', value: 'movement' },
        { label: 'Writing', value: 'writing' },
        { label: 'Memory', value: 'memory' },
        { label: 'Chess & puzzles', value: 'puzzles' },
        { label: 'Gardening & nature', value: 'nature' },
        { label: 'Languages', value: 'languages' },
      ],
    },
  ],
}

export const FeedPosts: CollectionConfig = {
  slug: 'feed-posts',
  admin: { group: 'Community', useAsTitle: 'title' },
  access: {
    create: isSignedIn,
    delete: ownRecord('author'),
    read: () => true,
    update: ownRecord('author'),
  },
  fields: [
    { name: 'author', type: 'relationship', relationTo: 'users', required: true },
    {
      name: 'kind',
      type: 'select',
      defaultValue: 'made-by-hand',
      options: [
        { label: 'Made by hand', value: 'made-by-hand' },
        { label: 'Book note', value: 'book-note' },
        { label: 'Walk', value: 'walk' },
        { label: 'Question', value: 'question' },
        { label: 'Milestone', value: 'milestone' },
      ],
    },
    { name: 'group', type: 'relationship', relationTo: 'groups' },
    { name: 'title', type: 'text', required: true },
    { name: 'body', type: 'textarea', required: true },
    { name: 'image', type: 'upload', relationTo: 'media' },
    { name: 'leaves', type: 'relationship', relationTo: 'users', hasMany: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'pending',
      options: [
        { label: 'Pending check', value: 'pending' },
        { label: 'Published', value: 'published' },
        { label: 'Rejected', value: 'rejected' },
      ],
    },
    {
      name: 'humanProof',
      type: 'select',
      options: [
        { label: 'Photo of handwriting', value: 'handwriting' },
        { label: 'Voice note', value: 'voice' },
        { label: 'Draft history', value: 'drafts' },
      ],
    },
  ],
}

export const Messages: CollectionConfig = {
  slug: 'messages',
  admin: { group: 'Communication', useAsTitle: 'createdAt' },
  access: {
    create: isSignedIn,
    delete: () => false,
    read: ({ req }) => {
      if (!req.user) return false
      if (req.user.collection === 'admins') return true
      const participantQueries: Where[] = [
        { sender: { equals: req.user.id } },
        { recipient: { equals: req.user.id } },
      ]
      return { or: participantQueries }
    },
    update: () => false,
  },
  fields: [
    { name: 'sender', type: 'relationship', relationTo: 'users', required: true },
    { name: 'recipient', type: 'relationship', relationTo: 'users', required: true },
    { name: 'group', type: 'relationship', relationTo: 'groups' },
    { name: 'request', type: 'relationship', relationTo: 'requests' },
    { name: 'message', type: 'textarea', required: true },
    { name: 'attachments', type: 'upload', relationTo: 'media', hasMany: true },
    { name: 'readAt', type: 'date' },
  ],
}
