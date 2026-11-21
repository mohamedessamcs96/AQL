import type { Access, CollectionConfig, PayloadRequest, Where } from 'payload'

const isStaff = (req: PayloadRequest) =>
  req.user?.collection === 'admins' ||
  (req.user?.collection === 'users' &&
    ['admin', 'reviewer'].includes(String(req.user.role)))

const isAppUser: Access = ({ req }) => req.user?.collection === 'users'

const ownedBy = (fields: string[]): Access => ({ req }) => {
  if (!req.user) return false
  if (isStaff(req)) return true
  if (req.user.collection !== 'users') return false
  const ownerQueries: Where[] = fields.map((field) => ({
    [field]: { equals: req.user?.id },
  }))
  return { or: ownerQueries }
}

export const Requests: CollectionConfig = {
  slug: 'requests',
  admin: { group: 'Work', useAsTitle: 'title' },
  access: {
    create: isAppUser,
    delete: ownedBy(['client']),
    read: ownedBy(['client', 'assignedBrain']),
    update: ownedBy(['client', 'assignedBrain']),
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'type',
      type: 'select',
      required: true,
      options: [
        { label: 'Ideas & strategy', value: 'ideas' },
        { label: 'Plan', value: 'plan' },
        { label: 'Book summary', value: 'book-summary' },
        { label: 'Research', value: 'research' },
        { label: 'Feedback & critique', value: 'feedback' },
        { label: 'Writing (letters, speeches)', value: 'writing' },
        { label: 'Tutoring', value: 'tutoring' },
        { label: 'Decision help', value: 'decision' },
        { label: 'Talk it through (call)', value: 'call' },
        { label: 'Human review', value: 'review' },
        { label: 'Other', value: 'other' },
      ],
    },
    { name: 'brief', type: 'textarea', required: true },
    { name: 'client', type: 'relationship', relationTo: 'users', required: true },
    { name: 'assignedBrain', type: 'relationship', relationTo: 'users' },
    { name: 'group', type: 'relationship', relationTo: 'groups' },
    { name: 'budget', type: 'number', min: 0, required: true },
    {
      name: 'deliveryFormat',
      type: 'select',
      defaultValue: 'written',
      options: [
        { label: 'Written', value: 'written' },
        { label: 'Handwritten scan', value: 'handwritten' },
        { label: 'Voice note', value: 'voice' },
        { label: 'Video / call', value: 'call' },
      ],
    },
    { name: 'attachments', type: 'upload', relationTo: 'media', hasMany: true },
    {
      name: 'visibility',
      type: 'select',
      defaultValue: 'public',
      options: [
        { label: 'Public', value: 'public' },
        { label: 'Invite only', value: 'invite' },
      ],
    },
    {
      name: 'milestones',
      type: 'array',
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'amount', type: 'number', min: 0 },
        { name: 'done', type: 'checkbox', defaultValue: false },
      ],
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'open',
      options: [
        { label: 'Open', value: 'open' },
        { label: 'Matched', value: 'matched' },
        { label: 'In progress', value: 'in-progress' },
        { label: 'In review', value: 'in-review' },
        { label: 'Completed', value: 'completed' },
        { label: 'Rejected', value: 'rejected' },
        { label: 'Disputed', value: 'disputed' },
      ],
    },
    { name: 'delivery', type: 'textarea' },
    { name: 'dueAt', type: 'date' },
    {
      name: 'humanCheck',
      type: 'group',
      fields: [
        { name: 'score', type: 'number', min: 0, max: 100 },
        {
          name: 'verdict',
          type: 'select',
          options: [
            { label: 'Pending', value: 'pending' },
            { label: 'Human-made', value: 'human' },
            { label: 'Needs review', value: 'review' },
            { label: 'AI detected', value: 'ai' },
          ],
        },
        { name: 'reviewNotes', type: 'textarea' },
      ],
    },
    {
      name: 'paymentStatus',
      type: 'select',
      defaultValue: 'held',
      options: [
        { label: 'Held in escrow', value: 'held' },
        { label: 'Released', value: 'released' },
        { label: 'Refunded', value: 'refunded' },
      ],
    },
  ],
}

export const Disputes: CollectionConfig = {
  slug: 'disputes',
  admin: { group: 'Trust & safety', useAsTitle: 'reason' },
  access: {
    create: isAppUser,
    delete: ({ req }) => isStaff(req),
    read: ownedBy(['openedBy']),
    update: ownedBy(['openedBy']),
  },
  fields: [
    { name: 'request', type: 'relationship', relationTo: 'requests', required: true },
    { name: 'openedBy', type: 'relationship', relationTo: 'users', required: true },
    { name: 'reason', type: 'text', required: true },
    { name: 'statement', type: 'textarea', required: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'submitted',
      options: [
        { label: 'Submitted', value: 'submitted' },
        { label: 'Human review', value: 'human-review' },
        { label: 'Resolved for client', value: 'client-resolved' },
        { label: 'Resolved for brain', value: 'brain-resolved' },
      ],
    },
    { name: 'resolution', type: 'textarea' },
    { name: 'reviewer', type: 'relationship', relationTo: 'users' },
  ],
}
